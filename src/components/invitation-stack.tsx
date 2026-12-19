import { Invitation } from "@/features/invitations/invitation";
import { createBoard } from "@/features/invitations/compositions";
import { templates } from "@/features/invitations/catalog";
import type { Locale } from "@/i18n/locale";
import s from "./event-book.module.css";

// Static examples, rendered with the same paper and typography as the studio.
export function InvitationStack({ locale }: { locale: Locale }) {
  return (
    <div className={s.stack} aria-hidden="true">
      {[
        [3, "Hodan & Ali"],
        [4, "Ayan"],
        [1, "Yasmin & Omar"],
      ].map(([index, title]) => (
        <div key={index}>
          <Invitation
            design={{ board: createBoard(templates[Number(index)]) }}
            template={templates[Number(index)]}
            event={{
              locale,
              title: String(title),
              starts_at: "2028-06-15T15:00:00Z",
              timezone: "Africa/Mogadishu",
              venue: "Mogadishu",
            }}
          />
        </div>
      ))}
    </div>
  );
}
