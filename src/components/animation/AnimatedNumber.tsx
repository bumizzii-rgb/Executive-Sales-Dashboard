import { useAnimatedNumber } from "@/hooks/useAnimatedNumber";

export interface AnimatedNumberProps {
  value: number;
  format: (value: number) => string;
  duration?: number;
}

// Thin display wrapper around the shared `useAnimatedNumber` engine — this
// is the one component every KPI card renders its headline number through
// (see KpiCard), so every card gets identical timing/easing for free. The
// counting logic itself lives in the hook so it can be reused by non-DOM
// consumers too, without duplicating the animation engine.
export function AnimatedNumber({ value, format, duration }: AnimatedNumberProps) {
  const display = useAnimatedNumber(value, duration);

  // tabular-nums (font-variant-numeric: tabular-nums) is set here, on the
  // component itself, so digits never shift width mid-tween regardless of
  // whether the caller remembered to add the class too.
  return <span className="tabular-nums">{format(display)}</span>;
}
