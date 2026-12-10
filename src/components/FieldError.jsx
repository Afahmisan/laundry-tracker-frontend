// Pesan validasi per input, dari ApiError.fields[name].
export default function FieldError({ error, name }) {
  const message = error?.fields?.[name];
  if (!message) return null;
  return <p className="mt-1 text-sm text-red-600">{message}</p>;
}
