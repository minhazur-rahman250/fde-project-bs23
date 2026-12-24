import { Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, inArray, sql } from 'drizzle-orm';
import { offsetOf, type Paging } from '../common/paging.js';
import { Database, type Db } from './database.js';
import { productChanges, products, users } from './schema.js';
import { has } from './text-search.js';

export type ProductRow = typeof products.$inferSelect;
export type ProductChanges = Partial<Pick<ProductRow, 'name' | 'price' | 'listed'>>;

export interface ProductFilter extends Paging {
  text?: string | undefined;
  /** Only products that can be chosen. */
  onlyListed: boolean;
}

@Injectable()
export class ProductsRepository {
  constructor(private readonly database: Database) {}

  async list(filter: ProductFilter): Promise<{ items: ProductRow[]; total: number }> {
    const where = and(
      filter.text ? has(products.name, filter.text) : undefined,
      filter.onlyListed ? products.listed : undefined,
    );
    const [total, items] = await Promise.all([
      this.database.db.$count(products, where),
      this.database.db
        .select()
        .from(products)
        .where(where)
        .orderBy(desc(products.listed), asc(sql`lower(${products.name})`), asc(products.id))
        .limit(filter.pageSize)
        .offset(offsetOf(filter)),
    ]);
    return { items, total };
  }

  async exists(id: string): Promise<boolean> {
    return (await this.database.db.$count(products, eq(products.id, id))) > 0;
  }

  /** Reads products and keeps them as they are until the transaction ends. */
  findMany(tx: Db, ids: string[]): Promise<ProductRow[]> {
    return tx.select().from(products).where(inArray(products.id, ids)).for('share');
  }

  async lock(tx: Db, id: string): Promise<ProductRow> {
    const [found] = await tx.select().from(products).where(eq(products.id, id)).for('update');
    return found!;
  }

  async insert(tx: Db, values: typeof products.$inferInsert): Promise<ProductRow> {
    const [saved] = await tx.insert(products).values(values).returning();
    return saved!;
  }

  /** Saves the changes and raises the version by one. */
  async update(tx: Db, id: string, changes: ProductChanges): Promise<ProductRow> {
    const [saved] = await tx
      .update(products)
      .set({ ...changes, version: sql`${products.version} + 1` })
      .where(eq(products.id, id))
      .returning();
    return saved!;
  }

  /** Remembers how the product is now. Entries are only added and read (SR-39). */
  async remember(tx: Db, product: ProductRow, actorId: string, happenedAt: Date): Promise<void> {
    const { id: productId, name, price, listed } = product;
    await tx.insert(productChanges).values({ productId, name, price, listed, actorId, happenedAt });
  }

  /** The latest first. */
  async changes(productId: string, paging: Paging) {
    const where = eq(productChanges.productId, productId);
    const [[found], items] = await Promise.all([
      this.database.db.select({ total: count() }).from(productChanges).where(where),
      this.database.db
        .select({
          id: productChanges.id,
          name: productChanges.name,
          price: productChanges.price,
          listed: productChanges.listed,
          happenedAt: productChanges.happenedAt,
          actor: { id: users.id, name: users.name },
        })
        .from(productChanges)
        .innerJoin(users, eq(users.id, productChanges.actorId))
        .where(where)
        .orderBy(desc(productChanges.id))
        .limit(paging.pageSize)
        .offset(offsetOf(paging)),
    ]);
    return { items, total: found!.total };
  }
}
