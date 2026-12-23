import type { SVGProps } from 'react';

/**
 * Chat-specific Apple Liquid Glass icon set (Lamp, Microphone, Send, Translate,
 * SpellCheck, Settings, Exit, Pause, Keyboard, Clear, Archive, MicOff).
 * All icons are 24x24 stroke glyphs inheriting `currentColor`.
 */

/** Lightbulb glyph used for the conversational hint/suggest button and tip cards. */
export function LampIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" {...props}>
      <path
        d="M10.3720703,18.3027344c0.8961792,0.6524658,1.512207,1.6149902,1.7525024,2.6845703h-1.0386353v2h9.7460938v-2h-0.9588623  c0.2359619-1.0702515,0.84198-2.0254517,1.7244873-2.6625977c2.4052734-1.7353516,3.7431641-4.421875,3.6708984-7.3701172  c-0.1152344-4.7070312-3.9169922-8.6318359-8.6552734-8.9350586C14.0097656,1.855957,11.5175781,2.7382812,9.625,4.5146484  c-1.8681641,1.7519531-2.8964844,4.1201172-2.8964844,6.6679688C6.7285156,14.0224609,8.0566406,16.6176758,10.3720703,18.3027344z   M16.4863281,4.015625c3.7128906,0.2373047,6.6923828,3.3071289,6.7822266,6.987793  c0.0556641,2.2788086-0.9794922,4.355957-2.8408203,5.699707c-1.4023438,1.0117188-2.3300781,2.5664062-2.5917969,4.2841797  l-3.6738281-0.0004883c-0.2646484-1.7124023-1.2001953-3.2729492-2.6132812-4.3012695  c-1.8193359-1.3232422-2.8203125-3.277832-2.8203125-5.5029297c0-1.9892578,0.8046875-3.8393555,2.2646484-5.2094727  C12.4794922,4.5791016,14.421875,3.8764648,16.4863281,4.015625z"
        fill="currentColor"
      />
      <path
        d="M19.7695312,11.0893555l0.0244141,0.9995117l2-0.0488281l-0.0244141-0.9995117  c-0.0703125-2.862793-2.4833984-5.3427734-5.3798828-5.5283203l-0.9970703-0.0639648l-0.1279297,1.9960938l0.9980469,0.0639648  C18.1513672,7.6293945,19.7246094,9.2358398,19.7695312,11.0893555z"
        fill="currentColor"
      />
      <rect width="6.779" height="2" x="12.569" y="24.574" fill="currentColor" />
      <path
        d="M15.96875,28c-0.5517578,0-0.9951172,0.4477539-0.9951172,1s0.453125,1,1.0048828,1c0.5527344,0,1-0.4477539,1-1  s-0.4472656-1-1-1H15.96875z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Microphone capsule + stand for the voice dock. */
export function MicrophoneIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="9" y="2" width="6" height="13" rx="3" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Slashed microphone for permission-denied states. */
export function MicrophoneOffIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="M12 19v3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path
        d="M16.95 16.95A7 7 0 0 1 5 12v-2m13.89 3.23A7 7 0 0 0 19 12v-2M9 9v3a3 3 0 0 0 5.12 2.12"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
      <path
        d="M15 9.34V5a3 3 0 0 0-5.68-1.33M2 2l20 20"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Paper-plane send glyph. */
export function SendIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 512 512" fill="none" aria-hidden="true" {...props}>
      <path
        d="M298.85,512c-0.82,0-1.65-0.02-2.48-0.06c-22.3-1.02-40.77-15.52-47.05-36.94l-44.59-152.03    c-2.23-7.6-8.1-13.47-15.69-15.69L37,262.68c-21.42-6.28-35.92-24.75-36.94-47.05c-1.02-22.3,11.74-42.01,32.5-50.22L441.49,3.71    c19.39-7.67,40.59-3.27,55.33,11.47c14.74,14.74,19.14,35.94,11.47,55.33l-161.7,408.93C338.69,499.43,320.12,512,298.85,512z     M446.7,16.88l5.21,13.18L42.98,191.76c-11.33,4.48-14.97,14.6-14.61,22.58c0.36,7.98,4.92,17.72,16.6,21.15l152.03,44.59    c16.9,4.96,29.95,18.01,34.91,34.91l44.59,152.03c3.43,11.69,13.17,16.24,21.15,16.6c7.99,0.36,18.1-3.28,22.58-14.61    l161.7-408.93c3.5-8.85,1.57-18.15-5.16-24.87c-6.73-6.73-16.02-8.66-24.87-5.16L446.7,16.88z"
        fill="currentColor"
      />
    </svg>
  );
}

/** Language-translation glyph for the Persian-translation chip. */
export function TranslateIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M22 22 17 12 12 22M14 18h6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Spell-check glyph ("A" with a checkmark) for grammar coaching. */
export function SpellCheckIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path d="m6 16 6-12 6 12M8 12h8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m16 20 2 2 4-4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Gear glyph for the speech settings sheet. */
export function SettingsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2Z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

/** Exit door glyph for exit-confirm actions. */
export function ExitIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M13 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 12H3m0 0 3.5-3.5M3 12l3.5 3.5"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Two-bar pause glyph for active audio playback. */
export function PauseIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <rect x="6" y="4.5" width="4" height="15" rx="1.4" />
      <rect x="14" y="4.5" width="4" height="15" rx="1.4" />
    </svg>
  );
}

/** Keyboard glyph toggling to the text input mode. */
export function KeyboardIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="2" y="5" width="20" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 12.5h.01M18 12.5h.01M8.5 15.5h7"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Clear / dismiss glyph used by the transcript capsule. */
export function ClearIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M6.4 19 5 17.6 10.6 12 5 6.4 6.4 5 12 10.6 17.6 5 19 6.4 13.4 12 19 17.6 17.6 19 12 13.4 6.4 19Z" />
    </svg>
  );
}

/** Archive box glyph for "add to Leitner" actions. */
export function ArchiveIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect x="2" y="3" width="20" height="5" rx="1.4" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8M10 12h4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
