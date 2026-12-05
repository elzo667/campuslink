import { useState, type FormEvent } from 'react';
import { buildMetadata, metadataToForm, METADATA_FIELDS, TYPE_META, validatePublication } from '../lib/publicationTypes';
import { PUBLICATION_TYPES, type Publication, type PublicationType } from '../types';
import { Field, TextArea } from './Field';
import { FormAlert, Spinner } from './States';

export interface PublicationFormValues {
  type: PublicationType;
  titre: string;
  description: string;
  metadata: Record<string, unknown>;
}

interface Props {
  initial?: Publication;
  submitLabel: string;
  busy: boolean;
  serverError?: string | null;
  onSubmit: (values: PublicationFormValues) => void;
  onCancel: () => void;
}

export function PublicationForm({ initial, submitLabel, busy, serverError, onSubmit, onCancel }: Props) {
  const editing = Boolean(initial);
  const [type, setType] = useState<PublicationType | null>(initial?.type ?? null);
  const [titre, setTitre] = useState(initial?.titre ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [values, setValues] = useState<Record<string, string>>(initial ? metadataToForm(initial.type, initial.metadata) : {});
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = validatePublication(type, titre, description, values);
    setErrors(found);
    if (Object.keys(found).length > 0 || !type) return;
    onSubmit({ type, titre: titre.trim(), description: description.trim(), metadata: buildMetadata(type, values) });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <fieldset disabled={editing}>
        <legend className="label">Type de publication</legend>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {PUBLICATION_TYPES.map((t) => {
            const m = TYPE_META[t];
            const selected = type === t;
            return (
              <label
                key={t}
                className={`flex min-h-[4.5rem] cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition active:scale-[0.98] ${
                  selected ? 'border-brand-600 bg-brand-50' : 'border-slate-200 bg-white hover:border-brand-200'
                } ${editing && !selected ? 'opacity-40' : ''}`}
              >
                <input
                  type="radio"
                  name="type"
                  value={t}
                  checked={selected}
                  onChange={() => {
                    setType(t);
                    setValues({});
                    setErrors({});
                  }}
                  className="sr-only"
                />
                <span aria-hidden="true" className="text-2xl">
                  {m.emoji}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-bold">{m.label}</span>
                  <span className="block truncate text-xs text-slate-500">{m.hint}</span>
                </span>
              </label>
            );
          })}
        </div>
        {errors.type && <p className="mt-1.5 text-xs font-medium text-red-700">{errors.type}</p>}
        {editing && <p className="mt-1.5 text-xs text-slate-500">Le type ne peut pas être modifié après la publication.</p>}
      </fieldset>

      {type && (
        <div className="animate-fade-in space-y-4">
          <Field label="Titre" value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={200} error={errors.titre} placeholder="Ex. : Chambre meublée près du campus" />
          <TextArea label="Description" rows={5} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={5000} error={errors.description} placeholder="Donne les détails utiles : conditions, disponibilités, comment te contacter…" />

          {METADATA_FIELDS[type].length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2">
              {METADATA_FIELDS[type].map((f) => (
                <Field
                  key={f.key}
                  label={`${f.label}${f.required ? ' *' : ''}`}
                  type={f.kind === 'number' ? 'text' : f.kind}
                  inputMode={f.kind === 'number' ? 'decimal' : undefined}
                  value={values[f.key] ?? ''}
                  placeholder={f.placeholder}
                  maxLength={f.max}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                  error={errors[f.key]}
                />
              ))}
            </div>
          )}
        </div>
      )}

      <FormAlert message={serverError} />

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Annuler
        </button>
        <button type="submit" disabled={busy || !type} className="btn-primary">
          {busy && <Spinner className="h-4 w-4" />}
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
