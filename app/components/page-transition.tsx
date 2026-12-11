"use client";

import type { ReactNode } from "react";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import SiteHeader from "@/app/components/site-header";
import HomePage from "@/app/page";
import AboutPage from "@/app/about/page";
import ServicesPage from "@/app/services/page";
import ContactPage from "@/app/contact/page";
import BookingPage from "@/app/book/page";

const routeOrder: Record<string, number> = {
  "/": 0,
  "/about": 1,
  "/services": 2,
  "/contact": 3,
  "/book": 4,
  "/dashboard": 5,
  "/admin/dashboard": 6,
  "/admin/login": 6,
};

const transitionEase = [0.76, 0, 0.24, 1] as const;
const adjacentDuration = 720;
const intermediateDuration = 220;
const finalDuration = 420;

type CarouselStep = {
  path: string;
  content: ReactNode;
};

type CarouselState = {
  steps: CarouselStep[];
  index: number;
  direction: number;
};

function getDirection(fromPath: string, toPath: string) {
  const fromOrder = routeOrder[fromPath] ?? 0;
  const toOrder = routeOrder[toPath] ?? fromOrder;
  return toOrder >= fromOrder ? 1 : -1;
}

function getIntermediatePaths(fromPath: string, toPath: string) {
  const knownPaths = ["/", "/about", "/services", "/contact", "/book"];
  const fromOrder = routeOrder[fromPath];
  const toOrder = routeOrder[toPath];

  if (fromOrder === undefined || toOrder === undefined || fromOrder >= 5 || toOrder >= 5) {
    return [fromPath, toPath];
  }

  if (fromOrder === toOrder) return [fromPath];

  const direction = toOrder > fromOrder ? 1 : -1;
  const paths = [fromPath];
  for (let index = fromOrder + direction; index !== toOrder; index += direction) {
    paths.push(knownPaths[index]);
  }
  paths.push(toPath);
  return paths;
}

export default function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/admin");
  const [authenticatedHeaderVisible, setAuthenticatedHeaderVisible] = useState(false);
  const previousPath = useRef(pathname);
  const outgoingChildren = useRef(children);
  const carouselRef = useRef<CarouselState | null>(null);
  const completeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lockUntil = useRef(0);
  const [carousel, setCarousel] = useState<CarouselState | null>(null);

  const routeContent = (path: string, fallback: ReactNode): ReactNode => {
    if (path === "/") return <HomePage />;
    if (path === "/about") return <AboutPage />;
    if (path === "/services") return <ServicesPage />;
    if (path === "/contact") return <ContactPage />;
    if (path === "/book") return <BookingPage />;
    return fallback;
  };

  useEffect(() => {
    const logo = new Image();
    logo.src = "/logo-transparent.png";
    void logo.decode?.().catch(() => undefined);

    const salon = new Image();
    salon.src = "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1400&q=85";
    void salon.decode?.().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (carouselRef.current) return;

    if (pathname !== previousPath.current) {
      const fromPath = previousPath.current;
      const fromChildren = outgoingChildren.current;
      startCarousel(fromPath, pathname, fromChildren, children);
    } else {
      outgoingChildren.current = children;
    }
  }, [pathname, children]);

  useEffect(() => {
    if (!carousel) return;

    if (completeTimer.current) clearTimeout(completeTimer.current);

    if (reduceMotion) {
      completeCarousel();
      return;
    }

    const isLast = carousel.index === carousel.steps.length - 1;
    if (isLast) {
      const finalWait = carousel.steps.length === 2 ? adjacentDuration : finalDuration;
      completeTimer.current = setTimeout(completeCarousel, finalWait);
      return;
    }

    const isFirstWithAdjacentDestination = carousel.index === 0 && carousel.steps.length === 2;
    const wait = isFirstWithAdjacentDestination ? adjacentDuration : intermediateDuration;
    completeTimer.current = setTimeout(() => {
      setCarouselIndex(carousel.index + 1);
    }, wait);

    return () => {
      if (completeTimer.current) clearTimeout(completeTimer.current);
    };
  }, [carousel, reduceMotion]);

  function setCarouselIndex(index: number) {
    setCarousel((current) => {
      if (!current) return current;
      const next = { ...current, index };
      carouselRef.current = next;
      return next;
    });
  }

  function finishCarousel(destinationPath: string) {
    const current = carouselRef.current;
    if (current) destinationPath = current.steps[current.steps.length - 1]?.path ?? destinationPath;
    previousPath.current = destinationPath;
    outgoingChildren.current = children;
    carouselRef.current = null;
    lockUntil.current = Date.now();
    setCarousel(null);
  }

  function completeCarousel() {
    const current = carouselRef.current;
    if (!current) return;
    finishCarousel(current.steps[current.steps.length - 1]?.path ?? pathname);
  }

  function startCarousel(fromPath: string, toPath: string, fromNode: ReactNode, toNode: ReactNode) {
    if (fromPath === toPath) return;

    const paths = getIntermediatePaths(fromPath, toPath);
    const steps = paths.map((path, index) => ({
      path,
      content: index === 0
        ? fromNode
        : index === paths.length - 1
          ? toNode
          : routeContent(path, null),
    }));

    const direction = getDirection(fromPath, toPath);
    const next: CarouselState = {
      steps,
      index: steps.length === 2 ? 1 : 0,
      direction,
    };
    carouselRef.current = next;
    lockUntil.current = Date.now() + (reduceMotion ? 0 : 1300);
    setCarousel(next);
  }

  function handleClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) return;

    const target = event.target;
    if (!(target instanceof Element)) return;

    const anchor = target.closest<HTMLAnchorElement>("a[href]");
    if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;

    const destination = new URL(anchor.href);
    if (destination.origin !== window.location.origin || destination.pathname === pathname) return;

    if (carouselRef.current || Date.now() < lockUntil.current) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    event.preventDefault();
    event.stopPropagation();
    startCarousel(pathname, destination.pathname, children, routeContent(destination.pathname, null));
    router.push(destination.pathname, { scroll: false });
  }

  const displayCarousel = carousel ?? null;

  return (
    <div className="fixed inset-0 isolate overflow-hidden bg-[#111110]" onClickCapture={handleClickCapture}>
      <SiteHeader onVisibilityChange={setAuthenticatedHeaderVisible} />
      <div className={`absolute inset-x-0 bottom-0 overflow-hidden bg-[#111110] ${authenticatedHeaderVisible ? "top-[82px]" : "top-0"}`}>
        {displayCarousel ? (
          <AnimatePresence mode="sync" initial={false} custom={displayCarousel.direction}>
            {displayCarousel.steps.slice(0, displayCarousel.index + 1).map((step, index) => {
              const isActive = index === displayCarousel.index;
              const isPrevious = index === displayCarousel.index - 1;
              const isLast = index === displayCarousel.steps.length - 1;
              const adjacentFinal = displayCarousel.steps.length === 2 && isLast;
              const enterDuration = isActive
                ? (adjacentFinal ? adjacentDuration : isLast ? finalDuration : intermediateDuration)
                : 0;
              const exitDuration = isLast ? 0 : (displayCarousel.steps.length === 2 ? adjacentDuration : intermediateDuration);

              if (displayCarousel.index === 0) {
                if (index !== 0) return null;
              } else if (index !== displayCarousel.index && index !== displayCarousel.index - 1) {
                return null;
              }

              return (
                <motion.div
                  key={`${displayCarousel.direction}-${step.path}-${index}`}
                  custom={displayCarousel.direction}
                  initial={isActive && displayCarousel.index !== 0
                    ? {
                        x: displayCarousel.direction > 0 ? "100%" : "-100%",
                        opacity: 1,
                      }
                    : false}
                  animate={isActive
                    ? { x: "0%", opacity: 1 }
                    : {
                        x: displayCarousel.direction > 0 ? "-100%" : "100%",
                        opacity: 1,
                      }}
                  exit={{
                    x: displayCarousel.direction > 0 ? "-100%" : "100%",
                    opacity: 1,
                  }}
                  transition={!isActive
                    ? { duration: exitDuration / 1000, ease: transitionEase }
                    : displayCarousel.index === 0
                      ? { duration: 0 }
                      : { duration: enterDuration / 1000, ease: transitionEase }}
                  className="absolute inset-0 isolate overflow-hidden bg-[#111110]"
                  style={{
                    zIndex: isActive ? 2 : 1,
                    contain: "layout paint",
                    clipPath: "inset(0)",
                    transform: "translateZ(0)",
                    backfaceVisibility: "hidden",
                    willChange: "transform",
                  }}
                  data-transition-page={step.path}
                >
                  <div className="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-y-contain bg-inherit">
                    {step.content}
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        ) : (
          <motion.div
            key={pathname}
            initial={reduceMotion ? false : { opacity: 1 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 isolate overflow-hidden bg-[#111110]"
            style={{ contain: "layout paint", clipPath: "inset(0)", transform: "translateZ(0)" }}
            data-transition-page={pathname}
          >
            <div className={`absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-y-contain ${isDashboard ? "bg-[#111110]" : pathname === "/services" ? "bg-[#f7f6f3]" : "bg-[#111110]"}`}>
              {children}
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}