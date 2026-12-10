// Shows ApiError.fields[name] under its input; `id` pairs with the input's aria-describedby.
export default function FieldError({ error, name, id }) {
  const message = error?.fields?.[name];
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-error">
      {message}
    </p>
  );
}
