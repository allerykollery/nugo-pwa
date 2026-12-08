import Svg, { Circle, Path } from 'react-native-svg';

export type IconName =
  | 'home'
  | 'away'
  | 'visits'
  | 'schedule'
  | 'settings'
  | 'close'
  | 'download'
  | 'back'
  | 'registeredMail'
  | 'delivery'
  | 'food'
  | 'guest'
  | 'inspection'
  | 'repair'
  | 'question'
  | 'alert'
  | 'camera'
  | 'door'
  | 'family'
  | 'report'
  | 'speaker'
  | 'speakerOff'
  | 'expand';

export function LineIcon({
  name,
  color,
  size = 22,
}: {
  name: IconName;
  color: string;
  size?: number;
}) {
  const stroke = {
    stroke: color,
    strokeWidth: 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none' as const,
  };

  return (
    <Svg fill="none" height={size} style={{ pointerEvents: 'none' }} viewBox="0 0 24 24" width={size}>
      {name === 'home' ? <Path {...stroke} d="M4 10.7 12 4l8 6.7V20a1 1 0 0 1-1 1h-5.1v-6.2H10.1V21H5a1 1 0 0 1-1-1z" /> : null}
      {name === 'away' ? (
        <>
          <Path {...stroke} d="M5 20V4h9v16M9 12h10M16 9l3 3-3 3" />
        </>
      ) : null}
      {name === 'visits' ? (
        <>
          <Path {...stroke} d="M9 7h10M9 12h10M9 17h10" />
          <Circle {...stroke} cx="5.5" cy="7" r="0.8" />
          <Circle {...stroke} cx="5.5" cy="12" r="0.8" />
          <Circle {...stroke} cx="5.5" cy="17" r="0.8" />
        </>
      ) : null}
      {name === 'schedule' ? (
        <>
          <Path {...stroke} d="M6 4v3M18 4v3M5 8h14" />
          <Path {...stroke} d="M6 6h12a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z" />
        </>
      ) : null}
      {name === 'settings' ? (
        <>
          <Path {...stroke} d="M4 8h16M4 16h16" />
          <Circle {...stroke} cx="9" cy="8" r="2.1" />
          <Circle {...stroke} cx="15" cy="16" r="2.1" />
        </>
      ) : null}
      {name === 'close' ? <Path {...stroke} d="M6 6l12 12M18 6 6 18" /> : null}
      {name === 'back' ? <Path {...stroke} d="M15 5 8 12l7 7" /> : null}
      {name === 'download' ? (
        <>
          <Path {...stroke} d="M12 4v11" />
          <Path {...stroke} d="M8 11l4 4 4-4" />
          <Path {...stroke} d="M5 19h14" />
        </>
      ) : null}
      {name === 'registeredMail' ? (
        <>
          <Path {...stroke} d="M4 6h16v12H4z" />
          <Path {...stroke} d="m4 8 8 6 8-6" />
        </>
      ) : null}
      {name === 'delivery' ? (
        <>
          <Path {...stroke} d="m4.5 8 7.5-4 7.5 4v8L12 20l-7.5-4zM4.5 8l7.5 4 7.5-4M12 12v8" />
          <Path {...stroke} d="m9 5.6 7.5 4v4l-2-1-2 1v-4l-7-3.8" />
        </>
      ) : null}
      {name === 'food' ? (
        <>
          <Path {...stroke} d="M4 11h16M6 11a6 6 0 0 1 12 0M12 5V3M5 20h14" />
          <Path {...stroke} d="M5 11v3h14v-3" />
        </>
      ) : null}
      {name === 'guest' ? (
        <>
          <Circle {...stroke} cx="12" cy="8" r="3" />
          <Path {...stroke} d="M5.5 20a6.5 6.5 0 0 1 13 0" />
        </>
      ) : null}
      {name === 'inspection' || name === 'repair' ? (
        <>
          <Path {...stroke} d="M8 5H6a1 1 0 0 0-1 1v14h14V6a1 1 0 0 0-1-1h-2M9 3h6v4H9z" />
          <Path {...stroke} d="m8.5 14 2.2 2.2 4.8-5" />
        </>
      ) : null}
      {name === 'question' ? (
        <>
          <Circle {...stroke} cx="12" cy="12" r="9" />
          <Path {...stroke} d="M9.7 9a2.4 2.4 0 1 1 3 2.3c-.7.3-.7.9-.7 1.7M12 16.5v.1" />
        </>
      ) : null}
      {name === 'alert' ? (
        <>
          <Path {...stroke} d="m12 4 9 16H3z" />
          <Path {...stroke} d="M12 9v5M12 17.5v.1" />
        </>
      ) : null}
      {name === 'camera' ? (
        <>
          <Path {...stroke} d="M4 8h4l1.5-2h5L16 8h4v11H4z" />
          <Circle {...stroke} cx="12" cy="13.5" r="3" />
        </>
      ) : null}
      {name === 'door' ? (
        <>
          <Path {...stroke} d="M6 21V3h12v18M3 21h18" />
          <Circle {...stroke} cx="14.5" cy="12" r="0.7" />
        </>
      ) : null}
      {name === 'family' ? (
        <>
          <Circle {...stroke} cx="12" cy="7" r="2.5" />
          <Circle {...stroke} cx="5.5" cy="9" r="2" />
          <Circle {...stroke} cx="18.5" cy="9" r="2" />
          <Path {...stroke} d="M7.5 20a4.5 4.5 0 0 1 9 0M1.8 19a3.7 3.7 0 0 1 4.7-3.6M22.2 19a3.7 3.7 0 0 0-4.7-3.6" />
        </>
      ) : null}
      {name === 'report' ? (
        <>
          <Path {...stroke} d="M5 20V10M12 20V4M19 20v-7M3 20h18" />
        </>
      ) : null}
      {name === 'speaker' ? (
        <>
          <Path {...stroke} d="M4 10h4l5-4v12l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
        </>
      ) : null}
      {name === 'speakerOff' ? (
        <>
          <Path {...stroke} d="M4 10h4l5-4v12l-5-4H4zM16 10l5 5M21 10l-5 5" />
        </>
      ) : null}
      {name === 'expand' ? (
        <>
          <Path {...stroke} d="M9 4H4v5M4 4l6 6" />
          <Path {...stroke} d="M15 4h5v5M20 4l-6 6" />
          <Path {...stroke} d="M9 20H4v-5M4 20l6-6" />
          <Path {...stroke} d="M15 20h5v-5M20 20l-6-6" />
        </>
      ) : null}
    </Svg>
  );
}
