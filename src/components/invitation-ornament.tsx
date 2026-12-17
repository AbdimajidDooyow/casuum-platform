import type { InvitationDesign } from "./invitation-artwork";

const sprig =
  "M8 90C35 83 58 63 75 38C82 27 88 15 92 5 M24 84C29 70 25 57 16 48C13 63 15 74 24 84 M32 80C48 80 60 76 68 65C52 62 40 69 32 80 M47 69C48 55 44 45 35 37C32 50 37 61 47 69 M56 60C69 62 80 56 86 46C73 44 63 49 56 60 M65 51C67 40 64 28 54 22C54 35 58 45 65 51 M75 38C86 38 95 34 100 25C90 23 81 29 75 38 M82 26C81 16 76 9 68 6C70 16 74 23 82 26 M12 88C9 80 6 77 2 76 M90 12C98 10 101 5 101 1";

export function InvitationOrnament({ design }: { design: InvitationDesign["id"] }) {
  return (
    <svg
      viewBox="0 0 300 400"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      fill="none"
      stroke="currentColor"
      strokeWidth="0.85"
    >
      {design === "garden" && (
        <>
          <rect x="13" y="13" width="274" height="374" opacity=".63" />
          <rect x="18" y="18" width="264" height="364" opacity=".32" />
          <path d="M36 348V145a114 114 0 0 1 228 0v203" opacity=".42" />
          <path d={sprig} transform="translate(22 19) scale(.82)" />
          <path d={sprig} transform="translate(278 381) rotate(180) scale(.82)" />
          <path d="M145 37l5-7 5 7-5 7zM145 363l5-7 5 7-5 7z" />
          <path d="M24 360h52m-52 6h35M224 40h52m-35-6h35" opacity=".5" />
        </>
      )}
      {design === "midnight" && (
        <>
          <path d="M23 14h254v372H23zM28 19h244v362H28z" opacity=".56" />
          <path
            d="M38 99V53h12V41h12V29h176v12h12v12h12v46M38 301v46h12v12h12v12h176v-12h12v-12h12v-46"
            opacity=".8"
          />
          <path d="M150 84V31m0 53L138 34m12 50 12-50m-12 50-27-43m27 43 27-43m-27 43-39-31m39 31 39-31M150 316v53m0-53-12 50m12-50 12 50m-12-50-27 43m27-43 27 43m-27-43-39 31m39-31 39 31" />
          <path d="M33 200l6-12 6 12-6 12zM255 200l6-12 6 12-6 12z" opacity=".65" />
        </>
      )}
      {design === "blue" && (
        <>
          <path d="M15 15h270v370H15zM22 22h256v356H22z" opacity=".45" />
          <path
            d="M44 30q6 23 23 23h166q17 0 23-23v340q-6-23-23-23H67q-17 0-23 23z"
            opacity=".62"
          />
          <path d="M36 87Q48 61 71 70C88 77 80 91 68 87C54 82 55 64 69 51M264 87Q252 61 229 70C212 77 220 91 232 87C246 82 245 64 231 51M36 313Q48 339 71 330C88 323 80 309 68 313C54 318 55 336 69 349M264 313Q252 339 229 330C212 323 220 309 232 313C246 318 245 336 231 349" />
          <path d="M143 70c0-10 14-10 14 0 0 8-7 13-7 13s-7-5-7-13zm0 260c0 10 14 10 14 0 0-8-7-13-7-13s-7 5-7 13z" />
        </>
      )}
      {design === "commencement" && (
        <>
          <path d="M22 15h256v370H22zM26 19h248v362H26z" opacity=".55" />
          <path d="M42 114h216m-216 177h216m-216 15h216m-216 38h216" opacity=".55" />
          <circle cx="150" cy="73" r="25" />
          <circle cx="150" cy="73" r="19" opacity=".5" />
          <path d="M150 59l4 9 10 5-10 4-4 10-4-10-10-4 10-5zM121 73H87m92 0h34" />
          <path d="M145 313h10m-13 5h16" opacity=".6" />
        </>
      )}
      {design === "assembly" && (
        <>
          <path d="M23 43h254M23 83h254M23 269h254M23 320h254M23 358h254" opacity=".68" />
          <path
            d="M210 83v186m8-186v186m8-186v186m8-186v186m8-186v186m8-186v186m8-186v186m8-186v186m8-186v186"
            opacity=".25"
          />
          <path d="M245 62h30m-15-10v20M23 335h35m-35 6h20" />
        </>
      )}
    </svg>
  );
}
