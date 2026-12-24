import { useState } from 'react';
import { useAddProduct, useChangeProduct, usePriceHistory, useProducts } from '../api/queries.js';
import type { Product } from '../api/types.js';
import { Dialog } from '../components/dialog.js';
import { TextField } from '../components/fields.js';
import { Form } from '../components/form.js';
import { PencilIcon, PlusIcon } from '../components/icons.js';
import { LeaveButton } from '../components/leave.js';
import {
  LoadProblem,
  Loading,
  Mark,
  PageHeading,
  Pagination,
  Refused,
} from '../components/parts.js';
import { SearchBox } from '../components/search-box.js';
import { showNotice } from '../lib/notice.js';
import { useIsDirector } from '../lib/use-user.js';
import { readNumber } from '../words/amounts.js';
import { useWords } from '../words/words.js';

export function ProductsPage() {
  const { t } = useWords();
  const isDirector = useIsDirector();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [isAdding, setIsAdding] = useState(false);
  const products = useProducts({ q, page, onlyListed: !isDirector });
  return (
    <>
      <div className="title-row">
        <div>
          <PageHeading>{t('priceList')}</PageHeading>
          <p className="quiet">{t('priceHint')}</p>
        </div>
        {isDirector && (
          <button
            type="button"
            className="primary"
            data-testid="products-add"
            onClick={() => setIsAdding(true)}
          >
            <PlusIcon /> {t('addProduct')}
          </button>
        )}
      </div>
      <SearchBox
        id="products-search"
        label={t('searchProducts')}
        q={q}
        onSearch={(text) => {
          setQ(text);
          setPage(1);
        }}
      />
      {products.data ? (
        <section aria-label={t('priceList')} aria-busy={products.isPlaceholderData}>
          {products.data.total === 0 ? (
            <p className="card quiet" role="status">
              {t(q.trim() ? 'noProductMatch' : 'noProducts')}
            </p>
          ) : (
            <ul className="rows card">
              {products.data.items.map((product) => (
                <ProductRow key={product.id} product={product} />
              ))}
            </ul>
          )}
          <Pagination {...products.data} onChange={setPage} />
        </section>
      ) : products.error ? (
        <LoadProblem error={products.error} retry={products.refetch} />
      ) : (
        <Loading />
      )}
      {isAdding && <AddDialog onClose={() => setIsAdding(false)} />}
    </>
  );
}

function ProductRow({ product }: { product: Product }) {
  const { money } = useWords();
  return (
    <li className="product" data-testid="product-row">
      <p className="row-title">
        <strong>{product.name}</strong> {!product.listed && <Mark state="offList" />}
      </p>
      <strong className="amount">{money(product.price)}</strong>
      {useIsDirector() && <ProductActions product={product} />}
    </li>
  );
}

function ProductActions({ product }: { product: Product }) {
  const { t } = useWords();
  const { id, name, listed, version } = product;
  const [open, setOpen] = useState<'change' | 'earlier' | null>(null);
  const change = useChangeProduct(id);
  const label = (text: 'change' | 'earlierPrices' | 'takeOff' | 'putBack') => ({
    children: t(text),
    'aria-label': t('actionFor', { action: t(text), name }),
  });
  const onSuccess = () => showNotice(listed ? 'productTakenOff' : 'productPutBack');
  return (
    <div className="buttons">
      <button
        type="button"
        data-testid="product-change"
        aria-label={t('actionFor', { action: t('change'), name })}
        onClick={() => setOpen('change')}
      >
        <PencilIcon /> {t('change')}
      </button>
      <button
        type="button"
        data-testid="product-listed"
        disabled={change.isPending}
        onClick={() => change.mutate({ listed: !listed, version }, { onSuccess })}
        {...label(listed ? 'takeOff' : 'putBack')}
      />
      <button
        type="button"
        data-testid="product-earlier"
        onClick={() => setOpen('earlier')}
        {...label('earlierPrices')}
      />
      {change.error && <Refused error={change.error} />}
      {open === 'change' && <ChangeDialog product={product} onClose={() => setOpen(null)} />}
      {open === 'earlier' && <EarlierDialog product={product} onClose={() => setOpen(null)} />}
    </div>
  );
}

interface FormProps {
  title: 'addProduct' | 'changeProduct';
  initial: { name: string; price: string };
  save: Pick<ReturnType<typeof useAddProduct>, 'error' | 'isPending'>;
  onSave: (product: { name: string; price: number }, done: { onSuccess: () => void }) => void;
  onClose: () => void;
}

function ProductDialog({ title, initial, save, onSave, onClose }: FormProps) {
  const { t } = useWords();
  const [typed, setTyped] = useState(initial);
  const onSuccess = () => {
    onClose();
    showNotice('productSaved');
  };
  const field = (name: keyof typeof typed) => ({
    id: `product-form-${name}`,
    value: typed[name],
    onChange: (value: string) => setTyped({ ...typed, [name]: value }),
    error: save.error?.fields[name],
  });
  return (
    <Dialog title={t(title)} onClose={onClose}>
      <Form
        id="product-form"
        error={save.error}
        sending={save.isPending}
        submitLabel={t('save')}
        onSubmit={() => onSave({ ...typed, price: readNumber(typed.price) }, { onSuccess })}
        leave={<LeaveButton onClose={onClose} />}
      >
        <TextField label={t('productName')} {...field('name')} />
        <TextField
          label={t('price')}
          inputMode="numeric"
          hint={t('amountHint')}
          {...field('price')}
        />
      </Form>
    </Dialog>
  );
}

function AddDialog({ onClose }: { onClose: () => void }) {
  const add = useAddProduct();
  return (
    <ProductDialog
      title="addProduct"
      initial={{ name: '', price: '' }}
      save={add}
      onSave={add.mutate}
      onClose={onClose}
    />
  );
}

function ChangeDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const change = useChangeProduct(product.id);
  // The list is loaded again after a refusal, but this person has still seen the older version.
  const [version] = useState(product.version);
  return (
    <ProductDialog
      title="changeProduct"
      initial={{ name: product.name, price: String(product.price) }}
      save={change}
      onSave={(typed, done) => change.mutate({ ...typed, version }, done)}
      onClose={onClose}
    />
  );
}

function EarlierDialog({ product, onClose }: { product: Product; onClose: () => void }) {
  const { t, money, time } = useWords();
  const [page, setPage] = useState(1);
  const history = usePriceHistory(product.id, page);
  return (
    <Dialog
      title={t('actionFor', { action: t('earlierPrices'), name: product.name })}
      onClose={onClose}
    >
      {history.data ? (
        <ol className="history" data-testid="price-history">
          {history.data.items.map(({ id, name, price, listed, actor, happenedAt }) => (
            <li key={id}>
              <p>
                <strong className="amount">{money(price)}</strong> {name}{' '}
                {!listed && <Mark state="offList" />}
              </p>
              <p className="quiet">{t('byAt', { name: actor.name, time: time(happenedAt) })}</p>
            </li>
          ))}
        </ol>
      ) : history.error ? (
        <LoadProblem error={history.error} retry={history.refetch} />
      ) : (
        <Loading />
      )}
      {history.data && <Pagination {...history.data} onChange={setPage} />}
      <button type="button" data-testid="dialog-close" onClick={onClose}>
        {t('close')}
      </button>
    </Dialog>
  );
}
