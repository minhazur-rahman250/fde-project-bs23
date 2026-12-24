import { Injectable } from '@nestjs/common';
import { Clock } from '../common/clock.js';
import { breaksUnique, Refusal } from '../common/errors.js';
import type { Paging } from '../common/paging.js';
import { SecurityLog } from '../common/security-log.js';
import { Database } from '../database/database.js';
import { ProductsRepository, type ProductChanges } from '../database/products.repository.js';
import { PRODUCT_NAME_UNIQUE } from '../database/schema.js';
import type { Caller } from '../domain/types.js';
import type { ChangeProductBody, NewProductBody, ProductQuery } from './product.bodies.js';
import {
  toProductView,
  type ProductHistoryView,
  type ProductPageView,
  type ProductView,
} from './product.view.js';

/** The fields have been checked before any of these methods runs. */
@Injectable()
export class ProductsService {
  private readonly security = new SecurityLog();

  constructor(
    private readonly database: Database,
    private readonly products: ProductsRepository,
    private readonly clock: Clock,
  ) {}

  async list({ q, onlyListed, page, pageSize }: ProductQuery): Promise<ProductPageView> {
    const filter = { text: q, onlyListed: onlyListed === 'true', page, pageSize };
    const { items, total } = await this.products.list(filter);
    return { items: items.map(toProductView), page, pageSize, total };
  }

  async add(caller: Caller, { name, price }: NewProductBody): Promise<ProductView> {
    return this.refusingUsedName(() =>
      this.database.transaction(async (tx) => {
        const now = this.clock.now();
        const product = await this.products.insert(tx, { name, price, createdAt: now });
        await this.products.remember(tx, product, caller.id, now);
        return toProductView(product);
      }),
    );
  }

  async change(caller: Caller, id: string, body: ChangeProductBody): Promise<ProductView> {
    const { version, ...wanted } = body;
    let isOtherPrice = false;
    const view = await this.refusingUsedName(() =>
      this.database.transaction(async (tx) => {
        const product = await this.products.lock(tx, id);
        if (product.version !== version) throw new Refusal('PRODUCT_CHANGED');
        const next: Required<ProductChanges> = {
          name: wanted.name ?? product.name,
          price: wanted.price ?? product.price,
          listed: wanted.listed ?? product.listed,
        };
        isOtherPrice = next.price !== product.price;
        const isOther =
          isOtherPrice || next.name !== product.name || next.listed !== product.listed;
        if (!isOther) return toProductView(product);
        const saved = await this.products.update(tx, id, next);
        await this.products.remember(tx, saved, caller.id, this.clock.now());
        return toProductView(saved);
      }),
    );
    if (isOtherPrice) this.security.record('PRICE_CHANGED', caller.id, id);
    return view;
  }

  async historyOf(id: string, { page, pageSize }: Paging): Promise<ProductHistoryView> {
    const { items, total } = await this.products.changes(id, { page, pageSize });
    return { items, page, pageSize, total };
  }

  /** The unique index decides, so two requests at the same moment cannot both succeed. */
  private async refusingUsedName<T>(save: () => Promise<T>): Promise<T> {
    try {
      return await save();
    } catch (error) {
      throw breaksUnique(error, PRODUCT_NAME_UNIQUE) ? new Refusal('NAME_USED') : error;
    }
  }
}
