import clsx from 'clsx';

import { publication } from '@/config/publication';

/**
 * The Novus Data logo: the ND monogram and the name, drawn from the supplied
 * artwork (brand option A, horizontal and mark). The outlines are the file's own,
 * rounded to a tenth of a unit; do not redraw or re-letter them.
 *
 * Two inks. The ring, the D and "Data" keep the logo's own blue; the N and
 * "Novus" take the colour of the text around them, so one component serves the
 * navy header and a white page.
 */
const LOGO_BLUE = '#6D89B8';

/** [x offset, outline] for each letter. */
const NOVUS: ReadonlyArray<readonly [string, string]> = [
  ['126', 'M32.5 0 18.6 -23.6 13.9 -33.2H13.7V0H5.4V-46.1H15L28.8 -22.4L33.6 -12.9H33.8V-46.1H42V0Z'],
  ['174.65', 'M18.5 0.8Q13.7 0.8 10.1 -1.4Q6.5 -3.6 4.5 -7.7Q2.6 -11.7 2.6 -17.3Q2.6 -22.8 4.5 -26.8Q6.5 -30.8 10.1 -33Q13.7 -35.2 18.5 -35.2Q23.5 -35.2 27.1 -33Q30.7 -30.8 32.6 -26.8Q34.6 -22.8 34.6 -17.3Q34.6 -11.7 32.6 -7.7Q30.7 -3.6 27.1 -1.4Q23.5 0.8 18.5 0.8ZM18.5 -6Q21.9 -6 23.8 -8.1Q25.7 -10.2 25.7 -14.1V-20.5Q25.7 -24.4 23.8 -26.4Q21.9 -28.4 18.5 -28.4Q15.3 -28.4 13.4 -26.4Q11.4 -24.4 11.4 -20.5V-14.1Q11.4 -10.2 13.4 -8.1Q15.3 -6 18.5 -6Z'],
  ['213.01', 'M22.3 0H12.3L0.8 -34.5H9.1L13.9 -19.6L17.3 -7.3H17.8L21.1 -19.6L25.8 -34.5H33.9Z'],
  ['248.8', 'M25.5 0V-5.7H25.1Q24.3 -3.2 22 -1.2Q19.8 0.8 15.5 0.8Q10.2 0.8 7.4 -2.7Q4.5 -6.3 4.5 -12.7V-34.5H12.9V-13.5Q12.9 -10 14.3 -8.1Q15.7 -6.2 18.7 -6.2Q20.4 -6.2 21.9 -6.8Q23.5 -7.4 24.5 -8.6Q25.5 -9.8 25.5 -11.7V-34.5H33.9V0Z'],
  ['288.8', 'M16.2 0.8Q11.2 0.8 7.9 -0.9Q4.5 -2.6 1.9 -5.5L7.1 -10.6Q9 -8.4 11.3 -7.1Q13.5 -5.9 16.5 -5.9Q19.5 -5.9 20.9 -6.9Q22.2 -8 22.2 -9.8Q22.2 -11.4 21.3 -12.2Q20.3 -13.1 18 -13.5L14.6 -13.9Q10.9 -14.4 8.3 -15.6Q5.7 -16.9 4.4 -19.1Q3.1 -21.3 3.1 -24.4Q3.1 -29.4 6.7 -32.3Q10.3 -35.2 16.2 -35.2Q19.5 -35.2 21.9 -34.6Q24.4 -34 26.2 -32.8Q28.1 -31.5 29.6 -29.8L24.7 -24.9Q23.2 -26.5 21.1 -27.5Q18.9 -28.6 16.4 -28.6Q13.8 -28.6 12.5 -27.6Q11.2 -26.7 11.2 -25Q11.2 -23.3 12.2 -22.4Q13.3 -21.5 15.7 -21.1L19.2 -20.7Q24.9 -19.9 27.6 -17.3Q30.4 -14.8 30.4 -10.5Q30.4 -7.2 28.6 -4.6Q26.9 -2 23.7 -0.6Q20.5 0.8 16.2 0.8Z'],
];

const DATA: ReadonlyArray<readonly [string, string]> = [
  ['336.14', 'M5.4 0V-46.1H22.2Q28.2 -46.1 32.7 -43.5Q37.2 -40.9 39.6 -35.8Q42 -30.7 42 -23Q42 -15.4 39.6 -10.3Q37.2 -5.1 32.7 -2.6Q28.2 0 22.2 0ZM14.1 -7.7H22.2Q25.4 -7.7 27.8 -9Q30.2 -10.3 31.5 -12.9Q32.8 -15.5 32.8 -19.4V-26.7Q32.8 -30.6 31.5 -33.2Q30.2 -35.8 27.8 -37.1Q25.4 -38.3 22.2 -38.3H14.1Z'],
  ['382.81', 'M34.9 0H30.2Q28.3 0 26.8 -0.9Q25.3 -1.8 24.6 -3.5Q24 -4.6 23.8 -5.9H23.4Q22.6 -2.6 19.9 -0.9Q17.2 0.8 13.4 0.8Q8.1 0.8 5.3 -2Q2.4 -4.8 2.4 -9.4Q2.4 -12.9 4.2 -15.2Q5.9 -17.6 9.2 -18.7Q12.5 -19.9 17.2 -19.9H23V-22.4Q23 -25.3 21.5 -26.9Q20 -28.5 16.6 -28.5Q13.7 -28.5 11.8 -27.2Q10 -25.9 8.8 -24.2L3.8 -28.6Q5.7 -31.6 8.8 -33.4Q12 -35.2 17.2 -35.2Q24.2 -35.2 27.8 -32Q31.5 -28.8 31.5 -23V-6.7H34.9ZM23 -14.9H17.6Q14.3 -14.9 12.7 -13.8Q11 -12.7 11 -10.6V-9.5Q11 -7.5 12.4 -6.4Q13.8 -5.3 16.2 -5.3Q18.2 -5.3 19.7 -5.9Q21.2 -6.5 22.1 -7.6Q23 -8.7 23 -10.3Z'],
  ['420.91', 'M21.7 0H15.6Q11.3 0 9 -2.3Q6.7 -4.6 6.7 -8.8V-27.8H1.7V-34.5H4.3Q6.2 -34.5 6.9 -35.3Q7.6 -36.2 7.6 -38V-43.9H15.2V-34.5H22.2V-27.8H15.2V-6.7H21.7Z'],
  ['446.79', 'M34.9 0H30.2Q28.3 0 26.8 -0.9Q25.3 -1.8 24.6 -3.5Q24 -4.6 23.8 -5.9H23.4Q22.6 -2.6 19.9 -0.9Q17.2 0.8 13.4 0.8Q8.1 0.8 5.3 -2Q2.4 -4.8 2.4 -9.4Q2.4 -12.9 4.2 -15.2Q5.9 -17.6 9.2 -18.7Q12.5 -19.9 17.2 -19.9H23V-22.4Q23 -25.3 21.5 -26.9Q20 -28.5 16.6 -28.5Q13.7 -28.5 11.8 -27.2Q10 -25.9 8.8 -24.2L3.8 -28.6Q5.7 -31.6 8.8 -33.4Q12 -35.2 17.2 -35.2Q24.2 -35.2 27.8 -32Q31.5 -28.8 31.5 -23V-6.7H34.9ZM23 -14.9H17.6Q14.3 -14.9 12.7 -13.8Q11 -12.7 11 -10.6V-9.5Q11 -7.5 12.4 -6.4Q13.8 -5.3 16.2 -5.3Q18.2 -5.3 19.7 -5.9Q21.2 -6.5 22.1 -7.6Q23 -8.7 23 -10.3Z'],
];

function Monogram() {
  return (
    <g transform="translate(4 4) scale(0.21645) translate(-25 -25)">
      <circle cx="256" cy="256" r="224" fill="none" stroke={LOGO_BLUE} strokeWidth="14" />
      <path
        d="M239.49 150.09H273.65A105.91 105.91 0 0 1 273.65 361.91H239.49"
        fill="none"
        stroke={LOGO_BLUE}
        strokeWidth="38.72"
      />
      <g fill="currentColor">
        <rect x="93.72" y="130.73" width="38.72" height="250.53" />
        <rect x="239.49" y="130.73" width="38.72" height="250.53" />
        <polygon points="93.72,130.73 146.11,130.73 278.21,381.27 225.82,381.27" />
      </g>
    </g>
  );
}

/** The monogram and the name. Set the height with a class; the width follows. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 488 108"
      role="img"
      aria-label={publication.name}
      className={clsx('w-auto', className)}
    >
      <Monogram />
      <g fill="currentColor">
        {NOVUS.map(([x, d]) => (
          <path key={x} transform={`translate(${x} 77)`} d={d} />
        ))}
      </g>
      <g fill={LOGO_BLUE}>
        {DATA.map(([x, d]) => (
          <path key={x} transform={`translate(${x} 77)`} d={d} />
        ))}
      </g>
    </svg>
  );
}

/** The monogram alone. Decorative: every use sits beside the name in words. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 108 108" aria-hidden="true" focusable="false" className={className}>
      <Monogram />
    </svg>
  );
}
