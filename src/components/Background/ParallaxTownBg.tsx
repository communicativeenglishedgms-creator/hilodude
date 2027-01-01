import { useEffect, useRef } from 'react';
import { useAppStore } from '@/src/store/useAppStore';
import { isLowEndDevice } from '@/src/utils/deviceCapabilities';

/**
 * Three flat solid-colour parallax layers reacting to scroll via requestAnimationFrame.
 * Layer 1 (slowest): sky & clouds
 * Layer 2 (medium): distant town silhouette
 * Layer 3 (fastest): nearer trees & poles
 * Automatically stays still under reducedMotion or low-power devices.
 */
export function ParallaxTownBg() {
  const reducedMotion = useAppStore((s) => s.reducedMotion);
  const still = reducedMotion || isLowEndDevice();
  const worldMode = useAppStore((s) => s.worldMode);

  const layerSkyRef = useRef<HTMLDivElement | null>(null);
  const layerTownRef = useRef<HTMLDivElement | null>(null);
  const layerNearRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (still) {
      if (layerSkyRef.current) layerSkyRef.current.style.transform = 'none';
      if (layerTownRef.current) layerTownRef.current.style.transform = 'none';
      if (layerNearRef.current) layerNearRef.current.style.transform = 'none';
      return;
    }

    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY || 0;
      if (layerSkyRef.current) {
        layerSkyRef.current.style.transform = `translate3d(0, ${(-y * 0.05).toFixed(1)}px, 0)`;
      }
      if (layerTownRef.current) {
        layerTownRef.current.style.transform = `translate3d(0, ${(-y * 0.14).toFixed(1)}px, 0)`;
      }
      if (layerNearRef.current) {
        layerNearRef.current.style.transform = `translate3d(0, ${(-y * 0.25).toFixed(1)}px, 0)`;
      }
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [still]);

  const colors = {
    talk: { sky: '#EBE4D5', cloud: '#FBF7EF', town: '#DDD4C3', near: '#C9C0AD' },
    interview: { sky: '#E4EAEF', cloud: '#F6F9FB', town: '#D2DCE3', near: '#BECAD2' },
    vocab: { sky: '#ECE2CE', cloud: '#FAF3E6', town: '#D9CDB4', near: '#C4B89D' },
    tamil: { sky: '#EEDCCF', cloud: '#FAF0E8', town: '#DAC3B2', near: '#C5AA96' },
  }[worldMode];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 select-none dark:opacity-20"
    >
      {/* Layer 1: Flat sky band and clouds (slowest) */}
      <div
        ref={layerSkyRef}
        className="absolute inset-x-0 top-0 h-[54vh] transition-colors duration-500 will-change-transform"
        style={{ backgroundColor: colors.sky }}
      >
        <svg viewBox="0 0 1440 280" preserveAspectRatio="xMidYMin slice" className="w-full h-full">
          <rect x="110" y="64" width="132" height="28" rx="4" fill={colors.cloud} />
          <rect x="140" y="48" width="76" height="22" rx="4" fill={colors.cloud} />
          <rect x="640" y="88" width="160" height="26" rx="4" fill={colors.cloud} />
          <rect x="680" y="72" width="84" height="22" rx="4" fill={colors.cloud} />
          <rect x="1120" y="54" width="150" height="28" rx="4" fill={colors.cloud} />
          <rect x="1156" y="38" width="72" height="22" rx="4" fill={colors.cloud} />
        </svg>
      </div>

      {/* Layer 2: Distant flat town silhouette (medium) */}
      <div
        ref={layerTownRef}
        className="absolute inset-x-0 bottom-[-14vh] h-[48vh] will-change-transform"
      >
        <svg viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice" className="w-full h-full">
          <path
            d="M0 260V165h75v-35h60v35h40v-65h72v65h48v-25h58v25h70v-82h66v82h50v-44h88v44h62v-70h80v70h45v-30h90v30h58v-90h62v90h68v-42h94v42h64v-54h90v54h80V260Z"
            fill={colors.town}
          />
          {/* Simple temple tower silhouette */}
          <polygon points="452,82 472,42 492,82" fill={colors.town} />
          {/* Simple water tank silhouette */}
          <rect x="1032" y="68" width="42" height="24" rx="2" fill={colors.town} />
        </svg>
      </div>

      {/* Layer 3: Nearer flat trees and utility poles (fastest) */}
      <div
        ref={layerNearRef}
        className="absolute inset-x-0 bottom-[-24vh] h-[36vh] will-change-transform"
      >
        <svg viewBox="0 0 1440 220" preserveAspectRatio="xMidYMax slice" className="w-full h-full">
          {/* Utility poles */}
          <rect x="210" y="34" width="6" height="186" fill={colors.near} />
          <rect x="190" y="52" width="46" height="5" fill={colors.near} />
          <rect x="1190" y="42" width="6" height="178" fill={colors.near} />
          <rect x="1170" y="60" width="46" height="5" fill={colors.near} />
          {/* Simple flat tree canopies */}
          <rect x="64" y="138" width="12" height="82" fill={colors.near} />
          <circle cx="70" cy="122" r="32" fill={colors.near} />
          <rect x="1346" y="130" width="12" height="90" fill={colors.near} />
          <circle cx="1352" cy="112" r="36" fill={colors.near} />
          <rect x="760" y="154" width="10" height="66" fill={colors.near} />
          <circle cx="765" cy="142" r="24" fill={colors.near} />
          {/* Ground flat band */}
          <rect x="0" y="182" width="1440" height="38" fill={colors.near} />
        </svg>
      </div>
    </div>
  );
}
