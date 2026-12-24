import type { SVGProps } from 'react';
import logoUrl from '../assets/images/ic_logo.png';
import authVectorUrl from '../assets/images/auth_vector.png';
import dialogMessageVectorUrl from '../assets/images/dialog_message_vector.png';
import flashcardUrl from '../assets/images/ic_flashcard.png';
import homeDesktopBgUrl from '../assets/images/home_desktop_bg.jpg';
import loginDesktopHeroUrl from '../assets/images/login_desktop_hero.jpg';

export const appLogoSrc = logoUrl;
export const authVectorSrc = authVectorUrl;
export const dialogMessageVectorSrc = dialogMessageVectorUrl;
export const flashcardIconSrc = flashcardUrl;
export const homeDesktopBgSrc = homeDesktopBgUrl;
export const loginDesktopHeroSrc = loginDesktopHeroUrl;

export function SupportIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" {...props}>
      <path
        d="M14.167 9.004c0-.288 0-.432.043-.56.126-.374.458-.518.792-.67.373-.17.56-.255.746-.27.21-.017.42.028.6.129.239.133.405.388.575.595.786.955 1.18 1.432 1.323 1.958.116.425.116.87 0 1.294-.209.769-.872 1.412-1.363 2.009-.251.304-.376.456-.535.546-.183.101-.392.146-.6.129-.186-.015-.373-.1-.747-.271-.334-.152-.665-.296-.791-.669-.043-.129-.043-.273-.043-.561V9.004ZM5.833 9.004c0-.363-.01-.689-.303-.944-.107-.092-.248-.156-.531-.286-.374-.17-.561-.255-.746-.27-.556-.045-.855.335-1.175.725-.787.954-1.18 1.431-1.325 1.958-.116.424-.116.87 0 1.294.21.768.874 1.412 1.364 2.008.309.375.605.717 1.136.675.185-.015.372-.1.746-.271.284-.129.424-.193.531-.286.293-.255.303-.581.303-.943V9.004Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.167 7.5C4.167 4.738 6.778 2.5 10 2.5s5.833 2.238 5.833 5m0 6.667v.666c0 1.473-1.491 2.667-3.333 2.667h-1.667"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

export function TelegramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" {...props}>
      <path
        fill="#2AABEE"
        d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0z"
      />
      <path
        fill="#FFFFFF"
        d="M17.894 8.221l-1.97 9.28c-.145.658-.537.818-1.084.508l-3-2.21-1.446 1.394c-.16.16-.295.295-.605.295l.213-3.054 5.56-5.022c.242-.213-.054-.334-.373-.121l-6.869 4.326-2.96-.924c-.64-.203-.654-.64.135-.954l11.566-4.458c.538-.196 1.006.128.832.941z"
      />
    </svg>
  );
}

export function RubikaIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 510 550" aria-hidden="true" {...props}>
      <g transform="translate(-1270 -575)">
        <path
          fill="#B8CE01"
          d="M1523.57 579.8h1.76c.48 42.73-.25 128.44-.25 128.44-40.86-22.92-82-45.3-122.84-68.29q40.13-22.82 80.32-45.51c12.69-7.16 26.33-13.31 41-14.64Z"
        />
        <path
          fill="#7DB425"
          d="M1525.23 579.79h3c15.89 1.43 30.25 9 43.94 16.68q38.24 21.57 76.38 43.34c-41 22.73-82.45 45.82-123.51 68.48-.35-42.73.63-85.77.15-128.5Z"
        />
        <path
          fill="#F6A925"
          d="M1402.27 639.9l122.84 68.29-123.69 72.26s-.06-45.85.08-68.71c-.11-23.74.77-71.84.77-71.84Z"
        />
        <path
          fill="#35AC9D"
          d="M1648.69 639.82l.35.19c-.1 42.59 0 85.18 0 127.77-.07 4.17-.11 12.77-.11 12.77l-123.81-72.31s82.58-45.69 123.61-68.42Z"
        />
        <path
          fill="#59D6BD"
          d="M1648.94 640c27.28 15.51 54.37 31.36 81.47 47.17 13.11 7.36 27 15.52 34.16 29.39-38.38 21.25-115.68 64-115.68 64s-.06-8.61 0-12.78c0-42.59-.06-85.18 0-127.77Z"
        />
        <path
          fill="#EF7414"
          d="M1324 684.82c25.65-15 78.19-44.88 78.19-44.88l-.72 140.51s-77-42.45-115.26-63.71c8.34-14.82 23.4-23.83 37.79-31.92Z"
        />
        <path
          fill="#E74B50"
          d="M1277.5 772.82c.11-18.86-.23-38.88 8.66-56.08 38.29 21.26 115.26 63.71 115.26 63.71-41.37 23.92-82.54 48.2-123.89 72.15-.06-26.6 0-53.19 0-79.78Z"
        />
        <path
          fill="#794387"
          d="M1764.57 716.56c7.54 14.1 8.64 30.5 8.22 46.19 0 29.81 0 90.11 0 90.11l-123.88-72.31s77.28-42.74 115.66-63.99Z"
        />
        <path
          fill="#E4E4E4"
          d="M1401.42 780.45c.19-.08 123.66 68.54 123.66 68.54s.05 71.69.07 106.76c.2 11.29-.07 34.11-.07 34.11-41.27-22.78-82.32-45.76-123.6-68.54l-.07-.31q0-70.28 0-140.56Z"
        />
        <path
          fill="#794387"
          d="M1277.53 852.6c41.35-24 82.52-48.23 123.89-72.15q-.06 70.29 0 140.56c-6.35-2.65-12.13-6.43-18.19-9.64C1348 892 1312.88 872.18 1277.52 853v-.37Z"
        />
        <path
          fill="#F1F1F1"
          d="M1648.89 780.55q0 43.1 0 86.18c-.13 18.27.46 36.47 0 54.73-41.21 22.4-123.82 68.4-123.82 68.4s.27-22.82.07-34.11c0-35.07-.07-106.76-.07-106.76Z"
        />
        <path
          fill="#4C3683"
          d="M1648.89 780.55s123.88 72.14 123.88 72.31c-41.17 22.82-123.87 68.6-123.87 68.6h0c.46-18.26-.13-36.46 0-54.73q0-43.1 0-86.18Z"
        />
        <path
          fill="#4C3683"
          d="M1277.52 853c35.36 19.21 70.43 39 105.7 58.4 6.06 3.21 11.84 7 18.19 9.64l.07.31q-57 33.23-113.94 66.49c-4-6.09-6-13.19-7.51-20.25-2.39-11.77-2.52-23.83-2.52-35.79q0-39.4 0-78.8Z"
        />
        <path
          fill="#E74B50"
          d="M1772.77 852.86c.06 27.65 0 55.3 0 82.95.4 17.73-.12 36.62-9.57 52.25-34.2-20-114.33-66.6-114.33-66.6s82.73-45.78 123.9-68.6Z"
        />
        <path
          fill="#0F68A0"
          d="M1287.54 987.81q56.94-33.3 113.94-66.49c-.25 46.83.08 93.67-.16 140.49q-40.35-22.75-80.49-45.86c-12.51-7.4-25.32-15.63-33.29-28.14Z"
        />
        <path
          fill="#49BDCA"
          d="M1401.48 921.32c41.28 22.78 82.33 45.76 123.6 68.54-41.2 24-123.7 72-123.76 71.95.24-46.82-.09-93.66.16-140.49Z"
        />
        <path
          fill="#F6A925"
          d="M1648.7 921.55l.2-.09c.12 46.84-.25 93.69.19 140.53l-.31.15c-32.66-19.51-65.71-38.4-98.52-57.68-8.26-4.7-25.18-14.6-25.18-14.6s82.41-45.86 123.62-68.31Z"
        />
        <path
          fill="#EF7414"
          d="M1648.9 921.46h0c3.65 2.49 80.13 46.62 114.33 66.6-4.86 8.3-12.56 14.39-20.32 19.84-12.52 8.42-25.88 15.47-38.9 23.05-18.31 10.35-36.5 20.91-54.92 31-.44-46.84-.07-93.69-.19-140.53Z"
        />
        <path
          fill="#7DB425"
          d="M1525.08 989.86v132.93c-10.25-1.51-21.42-3.87-30.5-9.08-31.11-17.26-62.27-34.42-93.26-51.9 41.2-24.05 82.56-47.9 123.76-71.95Z"
        />
        <path
          fill="#B8CE01"
          d="M1525.08 989.86s16.92 9.9 25.18 14.6c32.81 19.28 65.86 38.17 98.52 57.68q-47.79 26.44-95.57 53a62.48 62.48 0 0 1-25.87 7.69c-.56 0-2.26 0-2.26 0Z"
        />
      </g>
    </svg>
  );
}

export function AlertCircleIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
    </svg>
  );
}

export function GemIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M16.5 3h-9L3 9l9 12 9-12-4.5-6zM6.6 8.5l2.2-4h6.4l2.2 4H6.6zM11 18.1L5.1 10h4.2L11 18.1zm1-2.5L10 10h4l-2 5.6zm1 2.5l1.7-8.1h4.2L13 18.1z" />
    </svg>
  );
}

export function CloseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M6.4 19L5 17.6 10.6 12 5 6.4 6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19z" />
    </svg>
  );
}

export function CopyIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect
        x="9"
        y="9"
        width="11"
        height="11"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path
        d="M15 5.5A2.5 2.5 0 0 0 12.5 4h-6A2.5 2.5 0 0 0 4 6.5v6A2.5 2.5 0 0 0 5.5 15"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CheckedIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 25 25" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12.5 25C5.596 25 0 19.404 0 12.5S5.596 0 12.5 0 25 5.596 25 12.5 19.404 25 12.5 25Zm-1.471-9.825L7.573 11.716 6.25 13.039l3.899 3.901c.234.234.552.366.884.366s.65-.132.883-.366l7.44-7.438-1.327-1.327-7 7Z"
      />
    </svg>
  );
}

export function UncheckedIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 27 27" fill="none" aria-hidden="true" {...props}>
      <circle cx="13.5" cy="13.5" r="13" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function ArrowLeftIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 11 20" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10.634.292a1.063 1.063 0 0 0-1.464 0L.607 8.556a1.95 1.95 0 0 0 0 2.827l8.625 8.325c.4.385 1.048.39 1.454.01a.975.975 0 0 0 .01-1.425l-7.893-7.617a.975.975 0 0 1 0-1.414l7.83-7.557a.974.974 0 0 0 0-1.413"
      />
    </svg>
  );
}

/** Right-pointing chevron (`>`) used for RTL back navigation. */
export function ChevronRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 11 20" fill="currentColor" aria-hidden="true" {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M.366.292a1.063 1.063 0 0 1 1.464 0l8.563 8.264a1.95 1.95 0 0 1 0 2.827l-8.625 8.325c-.4.385-1.048.39-1.454.01a.975.975 0 0 1-.01-1.425l7.893-7.617a.975.975 0 0 0 0-1.414L.366 1.705a.974.974 0 0 1 0-1.413"
      />
    </svg>
  );
}

export function PlayIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M8 5.14v14l11-7-11-7Z" />
    </svg>
  );
}

export function EditIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 7.125L16.875 4.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RefreshIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function StarIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M10.975 18.847a2 2 0 0 1 2.049.002l3.34 1.997c.8.478 1.778-.229 1.568-1.123l-.877-3.72a2 2 0 0 1 .646-1.978l2.934-2.513c.705-.603.326-1.746-.6-1.819l-3.882-.325a2 2 0 0 1-1.671-1.205L12.968 4.63c-.358-.841-1.578-.841-1.936 0L9.52 8.154a2 2 0 0 1-1.67 1.203l-3.885.326c-.925.073-1.304 1.216-.6 1.819L6.3 14.015a2 2 0 0 1 .645 1.978l-.877 3.72c-.21.894.768 1.6 1.567 1.122l3.34-1.988Z" />
    </svg>
  );
}

export function StarOutlineIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M12 3.2l2.68 5.43 6 .87-4.34 4.23 1.02 5.97L12 16.88l-5.36 2.82 1.02-5.97-4.34-4.23 6-.87L12 3.2z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CrownIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M3.5 18.5h17v2h-17v-2zm0-2l-1.5-9 5.5 4L12 4.5l4.5 7 5.5-4-1.5 9h-17z" />
    </svg>
  );
}

export function LockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect
        x="4.5"
        y="10.5"
        width="15"
        height="10"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M8 10.5V7.5a4 4 0 118 0v3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ProfileIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="8.5" r="3.5" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M5 19.5c.8-3.4 3.5-5 7-5s6.2 1.6 7 5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HistoryIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M3.5 12a8.5 8.5 0 102.5-6.01L3.5 8.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 4.5v4h4M12 7.5v4.75l3 1.75"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ScenarioIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M4.5 6.5a2 2 0 012-2h11a2 2 0 012 2v8a2 2 0 01-2 2H9l-4.5 3.5v-13.5z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 9.5h7M8.5 12.5h4.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CheckIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M9 16.2l-3.5-3.5a.99.99 0 10-1.4 1.4l4.19 4.19c.39.39 1.02.39 1.41 0L20.3 7.7a.99.99 0 00-1.4-1.4L9 16.2z" />
    </svg>
  );
}

export function DoneIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M8.5 12.2l2.3 2.3 4.7-4.8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RoadmapIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M6 19a2 2 0 100-4 2 2 0 000 4zM18 9a2 2 0 100-4 2 2 0 000 4zM6 15V9a4 4 0 014-4h4M18 9v6a4 4 0 01-4 4h-4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SunIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.34 5.34l1.56 1.56M17.1 17.1l1.56 1.56M18.66 5.34l-1.56 1.56M6.9 17.1l-1.56 1.56"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MoonIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M20.5 14.2A8.5 8.5 0 019.8 3.5a8.5 8.5 0 1010.7 10.7z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SystemThemeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect
        x="3"
        y="4.5"
        width="18"
        height="12"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M9 20h6M12 16.5V20"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SignOutIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M10 5.5H6.5A2.5 2.5 0 004 8v8a2.5 2.5 0 002.5 2.5H10"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 8.5L19 12m0 0l-3.5 3.5M19 12H9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function VideoIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M10.5 9.75l4.5 2.25-4.5 2.25v-4.5z" fill="currentColor" />
    </svg>
  );
}

export function PlacementIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}

export function VolumeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M4 9.5v5a1.5 1.5 0 001.5 1.5H8l4 3.5V6L8 9.5H5.5A1.5 1.5 0 004 11v-1.5z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.5 9.2a4 4 0 010 5.6M18 6.8a7.5 7.5 0 010 10.4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrashIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M4.5 6.75h15M9.5 6.75V5.5A1.5 1.5 0 0111 4h2a1.5 1.5 0 011.5 1.5v1.25M6.5 6.75l.8 11.1A1.75 1.75 0 009.05 19.5h5.9a1.75 1.75 0 001.75-1.65l.8-11.1"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10.5 10.5v5.5M13.5 10.5v5.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function PlusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function MinusIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function ClockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M12 7.5V12l3 1.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BellIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M18 15.5V11a6 6 0 10-12 0v4.5L4.5 17.5h15L18 15.5z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M10.2 20.5a2 2 0 003.6 0" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

export function CalendarIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="3.5" y="5" width="17" height="15" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
      <path d="M3.5 9.5h17M8 3.5v3M16 3.5v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}
