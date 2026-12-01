import type { DetailField } from './DetailModal';

interface DetailFieldListProps {
  fields: DetailField[];
  valueClassName?: string;
}

/** Read-only label/value list used inside the details drawer. */
const DetailFieldList = ({ fields, valueClassName = 'text-slate-900' }: DetailFieldListProps) => (
  <dl className="space-y-4">
    {fields.map(({ label, value }) => (
      <div key={label} className="min-w-0">
        <dt className="text-xs font-medium text-slate-600">{label}</dt>
        <dd className={`mt-0.5 whitespace-pre-wrap text-sm [overflow-wrap:anywhere] ${valueClassName}`}>{value || '—'}</dd>
      </div>
    ))}
  </dl>
);

export default DetailFieldList;
