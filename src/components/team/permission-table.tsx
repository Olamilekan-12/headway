import { ACTIONS, ACTION_LABEL, ROLES, ROLE_LABEL, can, type Role } from "@/lib/roles";
import { CheckIcon } from "@/components/icons";

/**
 * What each role may do, drawn from the same table the buttons and the database tests use, so what this says
 * is what the product does. The column for your own role is tinted. Yes is a tick and no is a word, never
 * only a colour.
 */
export function PermissionTable({ role }: { role: Role }) {
  return (
    <div className="relative overflow-x-auto rounded-[20px] bg-surface shadow-lift ring-1 ring-hair">
      <table className="w-full min-w-[34rem] border-collapse text-left text-[14px]">
        <caption className="sr-only">What each role can do</caption>
        <thead>
          <tr className="border-b border-hair">
            <th scope="col" className="px-4 py-3.5 text-[13px] font-semibold text-ink-3 sm:px-5">
              Can they
            </th>
            {ROLES.map((r) => (
              <th key={r} scope="col" className={`w-24 px-2 py-3.5 text-center text-[13px] font-bold ${r === role ? "bg-signal-wash text-signal" : "text-ink-2"}`}>
                {ROLE_LABEL[r]}
                {r === role && <span className="sr-only"> (you)</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ACTIONS.map((a) => (
            <tr key={a} className="border-b border-hair last:border-0">
              <th scope="row" className="px-4 py-3 text-[14px] font-medium text-ink sm:px-5">
                {ACTION_LABEL[a]}
              </th>
              {ROLES.map((r) => (
                <td key={r} className={`px-2 py-3 text-center ${r === role ? "bg-signal-wash/50" : ""}`}>
                  {can(r, a) ? (
                    <span className="inline-grid size-6 place-items-center rounded-full bg-go-wash text-go">
                      <CheckIcon className="size-3.5" />
                      <span className="sr-only">Yes</span>
                    </span>
                  ) : (
                    <span className="text-[12px] font-semibold text-ink-3">No</span>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
