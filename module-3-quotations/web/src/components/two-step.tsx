import { useState } from 'react';
import { encode } from 'uqr';
import { useStartTwoStep, useTurnOffTwoStep, useTurnOnTwoStep } from '../api/queries.js';
import type { TwoStep } from '../api/types.js';
import { showNotice } from '../lib/notice.js';
import { useWords } from '../words/words.js';
import { TextField } from './fields.js';
import { Form } from './form.js';
import { Mark, Refused } from './parts.js';

/** The key as a picture. It is made here, so the key goes to no other service. */
function QrPicture({ address }: { address: string }) {
  const { size, data } = encode(address, { border: 3 });
  const squares = data.flatMap((row, y) =>
    row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : [])),
  );
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img">
      <title>{useWords().t('picture')}</title>
      <path d={squares.join('')} />
    </svg>
  );
}

type Change = ReturnType<typeof useTurnOnTwoStep>;
interface CodeFormProps {
  change: Change;
  submit: 'turnOn' | 'turnOff';
  onDone: () => void;
}

function CodeForm({ change, submit, onDone }: CodeFormProps) {
  const { t } = useWords();
  const [code, setCode] = useState('');
  return (
    <Form
      id="two-step"
      error={change.error}
      sending={change.isPending}
      submitLabel={t(submit)}
      onSubmit={() => change.mutate(code, { onSuccess: onDone })}
    >
      <TextField
        id="two-step-code"
        label={t('code')}
        hint={t('codeHint')}
        inputMode="numeric"
        autoComplete="one-time-code"
        value={code}
        onChange={setCode}
        error={change.error?.fields.code}
      />
    </Form>
  );
}

function TurnOn() {
  const { t } = useWords();
  const start = useStartTwoStep();
  const turnOn = useTurnOnTwoStep();
  const [started, setStarted] = useState<TwoStep | null>(null);
  if (!started) {
    return (
      <>
        {start.error && <Refused error={start.error} />}
        <button
          type="button"
          data-testid="two-step-start"
          disabled={start.isPending}
          onClick={() => start.mutate(undefined, { onSuccess: setStarted })}
        >
          {t('setUp')}
        </button>
      </>
    );
  }
  return (
    <>
      <p>{t('scan')}</p>
      <QrPicture address={started.address} />
      <p>
        {t('key')}: <code data-testid="two-step-key">{started.key}</code>
      </p>
      <CodeForm change={turnOn} submit="turnOn" onDone={() => showNotice('twoStepTurnedOn')} />
    </>
  );
}

const TurnOff = () => (
  <CodeForm
    change={useTurnOffTwoStep()}
    submit="turnOff"
    onDone={() => showNotice('twoStepTurnedOff')}
  />
);

export function TwoStepSection({ isOn }: { isOn: boolean }) {
  const { t } = useWords();
  return (
    <section className="card" aria-labelledby="two-step-heading">
      <h2 id="two-step-heading">
        {t('twoStep')} <Mark state={isOn ? 'twoStepOn' : 'twoStepOff'} />
      </h2>
      <p className="quiet">{t('twoStepAbout')}</p>
      {isOn ? <TurnOff /> : <TurnOn />}
    </section>
  );
}
