export default function Loading() {
  return (
    <div role="status" aria-label="Loading" className="grid gap-5">
      <div className="h-10 w-72 rounded-xl bg-sunk dim" />
      <div className="h-28 rounded-[20px] bg-sunk dim" />
      <div className="h-28 rounded-[20px] bg-sunk dim" />
      <div className="h-28 rounded-[20px] bg-sunk dim" />
    </div>
  );
}
