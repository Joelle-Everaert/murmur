import { NotFoundMessage } from "@/components/not-found-message";

export default function NotFound() {
  return (
    <main className="page-container flex flex-1 flex-col px-4 py-7 sm:px-7">
      <div className="flex flex-1 flex-col rounded-lg border bg-surface">
        <NotFoundMessage />
      </div>
    </main>
  );
}
