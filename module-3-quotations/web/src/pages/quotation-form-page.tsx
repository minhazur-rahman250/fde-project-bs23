import { useLayoutEffect, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router';
import { useChangeQuotation, useDeal, useMakeQuotation, useProducts } from '../api/queries.js';
import type { Deal, Made, Product, Quotation } from '../api/types.js';
import { TextField } from '../components/fields.js';
import { Form } from '../components/form.js';
import { PlusIcon } from '../components/icons.js';
import { LeaveLink } from '../components/leave.js';
import { BackLink, LoadProblem, Loading, PageHeading, Pagination } from '../components/parts.js';
import { SearchBox } from '../components/search-box.js';
import { showNotice } from '../lib/notice.js';
import { useDraft } from '../lib/use-draft.js';
import { useUser } from '../lib/use-user.js';
import { APPROVAL_LIMIT } from '../lib/views.js';
import { lineAmount, readNumber } from '../words/amounts.js';
import { useWords } from '../words/words.js';

interface TypedLine {
  productId: string;
  name: string;
  price: number;
  /** As it was typed. */
  quantity: string;
}
interface Typed {
  /** The saved Draft that is being changed, if there is one. */
  saved: Quotation | null;
  lines: TypedLine[];
}

const draftOf = ({ quotations }: Deal) => quotations.find(({ status }) => status === 'DRAFT');

function typedOf(deal: Deal): Typed {
  const saved = draftOf(deal) ?? null;
  const lines = (saved?.lines ?? []).map((line) => ({ ...line, quantity: String(line.quantity) }));
  return { saved, lines };
}

/** Makes the first quotation, or changes the Draft that a deal has. */
export function QuotationFormPage() {
  const { t } = useWords();
  const { id = '' } = useParams();
  const deal = useDeal(id);
  const page = `/deals/${id}`;
  if (deal.error && !deal.data) return <LoadProblem error={deal.error} retry={deal.refetch} />;
  // A copy from an earlier page may be old, and its version would be refused.
  if (!deal.data || !deal.isFetchedAfterMount) return <Loading />;
  const loadLatest = async () => (await deal.refetch({ throwOnError: true })).data!;
  return (
    <>
      <BackLink to={page} text="backToDeal" />
      <div>
        <PageHeading>{t(draftOf(deal.data) ? 'changeQuotation' : 'makeQuotation')}</PageHeading>
        <p className="quiet">{deal.data.customer}</p>
      </div>
      <Editor deal={deal.data} loadLatest={loadLatest} />
    </>
  );
}

function Editor({ deal, loadLatest }: { deal: Deal; loadLatest: () => Promise<Deal> }) {
  const { t } = useWords();
  const page = `/deals/${deal.id}`;
  const navigate = useNavigate();
  const make = useMakeQuotation(deal.id);
  const change = useChangeQuotation();
  const [typed, setTyped] = useDraft(useUser(), `${page}/quotation`, typedOf(deal));
  const [added, setAdded] = useState<string | null>(null);
  const { saved, lines } = typed;
  const save = saved ? change : make;

  // Nothing can be changed while the director looks at it, or when the deal is closed.
  const isChangeable =
    deal.closedAt === null && !deal.quotations.some((q) => q.status === 'WAITING');
  if (!isChangeable && !save.error && !save.isSuccess) return <Navigate to={page} replace />;

  const setLines = (changed: TypedLine[]) => {
    // A refusal names lines by their place, which has now changed.
    if (changed.length !== lines.length) save.reset();
    setTyped({ saved, lines: changed });
  };
  const add = ({ id, name, price }: Product) => {
    // A product that was in the saved Draft keeps its price there.
    const kept = saved?.lines.find(({ productId }) => productId === id);
    const line = { productId: id, name: kept?.name ?? name, price: kept?.price ?? price };
    setLines([...lines, { ...line, quantity: '1' }]);
    setAdded(id);
  };
  const onSuccess = () => {
    showNotice('quotationSaved', page);
    void navigate(page);
  };
  const submit = () => {
    const wanted = lines.map(({ productId, quantity }) => ({
      productId,
      quantity: readNumber(quantity),
    }));
    if (saved)
      change.mutate({ id: saved.id, version: saved.version, lines: wanted }, { onSuccess });
    else make.mutate({ lines: wanted }, { onSuccess });
  };
  const replaceWithLatest = async () => {
    const latest = await loadLatest().catch(() => null);
    if (!latest) return;
    setTyped(typedOf(latest));
    make.reset();
    change.reset();
  };
  const isOld = save.error?.code === 'QUOTATION_CHANGED' || save.error?.code === 'DRAFT_EXISTS';
  return (
    <div className="columns">
      <section aria-labelledby="chosen-heading">
        <h2 id="chosen-heading">{t('chosen')}</h2>
        <div className="card">
          <WhatIsDifferent />
          {saved?.approvedBy && <p className="message warning">{t('approvalWillGo')}</p>}
          <Form
            id="quotation-form"
            error={save.error}
            sending={save.isPending || save.isSuccess}
            submitLabel={t('save')}
            onSubmit={submit}
            leave={<LeaveLink to={page} />}
            help={
              isOld && (
                <button
                  type="button"
                  data-testid="quotation-form-load-latest"
                  onClick={() => void replaceWithLatest()}
                >
                  {t('loadLatest')}
                </button>
              )
            }
          >
            <Lines
              lines={lines}
              added={added}
              errors={save.error?.fields ?? {}}
              onChange={setLines}
            />
          </Form>
        </div>
      </section>
      <Picker chosen={lines} onAdd={add} />
    </div>
  );
}

/** What the page before told: the prices of the earlier version, and products that are gone. */
type Told = Partial<Pick<Made, 'leftOut' | 'earlierPrices'>> | null;

function WhatIsDifferent() {
  const { t } = useWords();
  const leftOut = (useLocation().state as Told)?.leftOut ?? [];
  if (leftOut.length === 0) return null;
  return <p className="message warning">{t('leftOut', { names: leftOut.join(', ') })}</p>;
}

interface LinesProps {
  lines: TypedLine[];
  /** The product that was added last. */
  added: string | null;
  errors: NonNullable<ReturnType<typeof useMakeQuotation>['error']>['fields'];
  onChange: (lines: TypedLine[]) => void;
}

function Lines({ lines, added, errors, onChange }: LinesProps) {
  const { t, money } = useWords();
  const list = useRef<HTMLUListElement>(null);
  const earlier = (useLocation().state as Told)?.earlierPrices ?? [];
  // The quantity of a product that was just added is the next thing to type.
  useLayoutEffect(() => {
    const field = list.current?.querySelector<HTMLInputElement>(`[id$="${added}"]`);
    field?.focus();
    field?.select();
  }, [added, lines.length]);
  const total = lines.reduce((sum, { price, quantity }) => sum + lineAmount(price, quantity), 0);
  return (
    <>
      {lines.length === 0 && <p className="quiet">{t('noLines')}</p>}
      <ul className="typed-lines" ref={list}>
        {lines.map((line, index) => {
          const { productId, name, price, quantity } = line;
          const was = earlier.find((one) => one.productId === productId)?.price;
          const problem = errors[`lines.${index}.productId`];
          return (
            <li key={productId} data-testid="quotation-line">
              <div>
                <strong>{name}</strong>
                <p className="quiet">{money(price)}</p>
                {was !== undefined && was !== price && (
                  <p className="changed-price">{t('earlierPrice', { price: money(was) })}</p>
                )}
                {problem && (
                  <p className="field-error" role="alert">
                    {t(`field.${problem}`)}
                  </p>
                )}
              </div>
              <TextField
                id={`quotation-quantity-${productId}`}
                label={t('quantity')}
                of={name}
                inputMode="numeric"
                value={quantity}
                onChange={(value) =>
                  onChange(lines.map((one) => (one === line ? { ...one, quantity: value } : one)))
                }
                error={errors[`lines.${index}.quantity`]}
              />
              <strong className="amount">{money(lineAmount(price, quantity))}</strong>
              <button
                type="button"
                className="small"
                data-testid="quotation-remove"
                aria-label={t('actionFor', { action: t('remove'), name })}
                onClick={() => onChange(lines.filter((one) => one !== line))}
              >
                {t('remove')}
              </button>
            </li>
          );
        })}
      </ul>
      {errors.lines && (
        <p className="field-error" role="alert">
          {t(`field.${errors.lines}`)}
        </p>
      )}
      <p className="total-row">
        <span>{t('total')}</span>
        <output className="amount" data-testid="quotation-total">
          {money(total)}
        </output>
      </p>
      {total > APPROVAL_LIMIT && (
        <p className="message" data-testid="quotation-above-limit">
          {t('mustApprove', { limit: money(APPROVAL_LIMIT) })}
        </p>
      )}
    </>
  );
}

interface PickerProps {
  chosen: TypedLine[];
  onAdd: (product: Product) => void;
}

/** The price list, to add products from. */
function Picker({ chosen, onAdd }: PickerProps) {
  const { t, money } = useWords();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const products = useProducts({ q, page, onlyListed: true });
  return (
    <section aria-labelledby="picker-heading">
      <h2 id="picker-heading">{t('addProducts')}</h2>
      <div className="card">
        <SearchBox
          id="picker-search"
          label={t('searchProducts')}
          q={q}
          onSearch={(text) => {
            setQ(text);
            setPage(1);
          }}
        />
        {products.error && !products.data && (
          <LoadProblem error={products.error} retry={products.refetch} />
        )}
        {products.data?.total === 0 && <p className="quiet">{t('noProductMatch')}</p>}
        <ul className="picker">
          {products.data?.items.map((product) => {
            const isChosen = chosen.some(({ productId }) => productId === product.id);
            return (
              <li key={product.id}>
                <div>
                  <span>{product.name}</span>
                  <p className="quiet">{money(product.price)}</p>
                </div>
                <button
                  type="button"
                  data-testid="picker-add"
                  aria-label={t('actionFor', {
                    action: t(isChosen ? 'added' : 'add'),
                    name: product.name,
                  })}
                  disabled={isChosen}
                  onClick={() => onAdd(product)}
                >
                  {!isChosen && <PlusIcon />} {t(isChosen ? 'added' : 'add')}
                </button>
              </li>
            );
          })}
        </ul>
        {products.data && <Pagination {...products.data} onChange={setPage} />}
      </div>
    </section>
  );
}
