"use client";

import { useEffect, useState } from "react";
import { animate, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { motionDuration, motionEase } from "./motion-tokens";

type AnimatedNumberProps = {
  value: number;
  prefix?: string;
  className?: string;
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-PH", { maximumFractionDigits: 0 }).format(value);
}

export default function AnimatedNumber({
  value,
  prefix = "",
  className,
}: AnimatedNumberProps) {
  const reducedMotion = useReducedMotion();
  const number = useMotionValue(reducedMotion ? value : 0);
  const rounded = useTransform(number, (current) => formatNumber(Math.round(current)));
  const [formatted, setFormatted] = useState(() => formatNumber(reducedMotion ? value : 0));

  useEffect(() => {
    if (reducedMotion) {
      number.set(value);
      return;
    }

    const unsubscribe = rounded.on("change", setFormatted);
    const controls = animate(number, value, {
      duration: motionDuration.emphasis,
      ease: motionEase.count,
    });

    return () => {
      unsubscribe();
      controls.stop();
    };
  }, [number, rounded, reducedMotion, value]);

  return <span className={className}>{prefix}{reducedMotion ? formatNumber(value) : formatted}</span>;
}
