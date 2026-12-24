"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

interface HeroSlide {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  media_type: 'image' | 'video';
  video_url?: string;
  cta: string;
  cta_link?: string;
  cta_secondary: string;
  cta_secondary_link?: string;
  display_order: number;
  is_active: boolean;
}

// Extract YouTube video ID from URL (supports regular videos and Shorts)
const getYouTubeVideoId = (url: string): string | null => {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/v\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/
  ];

  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match) return match[1];
  }
  return null;
}

export default function Hero() {
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const fetchSlides = async () => {
      try {
        const response = await fetch('/api/hero-slides');
        if (response.ok) {
          const data = await response.json();
          // Filter active slides and sort by display_order
          const activeSlides = data
            .filter((s: HeroSlide) => s.is_active)
            .sort((a: HeroSlide, b: HeroSlide) => a.display_order - b.display_order);
          setSlides(activeSlides);
        }
      } catch (error) {
        console.error('Error fetching hero slides:', error);
      }
    };
    fetchSlides();
  }, []);

  // Minimum swipe distance (in px)
  const minSwipeDistance = 50;

  // Auto-play functionality
  useEffect(() => {
    if (!isAutoPlaying || slides.length === 0) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [isAutoPlaying, slides.length]);

  // Loading state management
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        prevSlide();
      } else if (event.key === 'ArrowRight') {
        nextSlide();
      } else if (event.key >= '1' && event.key <= '3') {
        const slideIndex = parseInt(event.key) - 1;
        if (slideIndex < slides.length) {
          goToSlide(slideIndex);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const goToSlide = (index: number) => {
    setCurrentSlide(index);
    setIsAutoPlaying(false);
    // Resume auto-play after 10 seconds
    setTimeout(() => setIsAutoPlaying(true), 10000);
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % slides.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 10000);
  };

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length);
    setIsAutoPlaying(false);
    setTimeout(() => setIsAutoPlaying(true), 10000);
  };

  // Touch handlers for mobile swipe
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;

    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) {
      nextSlide();
    } else if (isRightSwipe) {
      prevSlide();
    }
  };

  if (!mounted) return <div className="min-h-[520px] sm:min-h-[600px] lg:min-h-[640px] xl:min-h-[700px] bg-[#04163b]" />;

  if (slides.length === 0 && !isLoading) return null;

  const dockItems = [
    { label: "Maximise protection", href: "#security-slides" },
    { label: "End-to-end AIDC", href: "#ai-carousel" },
    { label: "Power & performance", href: "#performance-accordion" },
    { label: "AIDC Hardware", href: "#featured-products" },
    { label: "Customer stories", href: "#testimonial-spotlight" },
  ];

  return (
    <section
      id="surface-business-home-hero-stage"
      className="relative bg-[#04163b] text-white overflow-hidden min-h-[520px] sm:min-h-[600px] lg:min-h-[min(calc(100svh-64px),700px)] xl:min-h-[700px] flex flex-col justify-between"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Full-Bleed Edge-to-Edge Background Media */}
      <div className="absolute inset-0 z-0">
        {slides.map((slide, index) => {
          const isActive = index === currentSlide;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}
            >
              {slide.media_type === 'video' && slide.video_url ? (
                (() => {
                  const videoId = getYouTubeVideoId(slide.video_url);
                  return videoId ? (
                    <div className={`absolute inset-0 w-full h-full overflow-hidden pointer-events-none select-none transition-opacity duration-500 ${isLoading ? 'opacity-0' : 'opacity-100'}`}>
                      <iframe
                        src={`https://www.youtube.com/embed/${videoId}?autoplay=1&mute=1&loop=1&playlist=${videoId}&controls=0&disablekb=1&fs=0&iv_load_policy=3&showinfo=0&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`}
                        className="absolute pointer-events-none"
                        allow="autoplay; encrypted-media"
                        tabIndex={-1}
                        style={{
                          position: 'absolute',
                          top: '50%',
                          left: '50%',
                          transform: 'translate(-50%, -50%) scale(1.22)',
                          width: 'max(100vw, 178vh)',
                          height: 'max(56.25vw, 100vh)',
                          pointerEvents: 'none',
                          border: 0,
                        }}
                        onLoad={() => index === 0 && setIsLoading(false)}
                      />
                    </div>
                  ) : (
                    <video
                      src={slide.video_url}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="auto"
                      className={`absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-500 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
                      onLoadedData={() => index === 0 && setIsLoading(false)}
                    />
                  );
                })()
              ) : (
                <Image
                  src={slide.image}
                  alt={slide.title}
                  fill
                  className={`object-cover object-center transition-opacity duration-500 ${isLoading ? 'opacity-0' : 'opacity-100'}`}
                  priority={index === 0}
                  sizes="100vw"
                  quality={index === 0 ? 90 : 75}
                  onLoad={() => index === 0 && setIsLoading(false)}
                />
              )}

              {isLoading && isActive && (
                <div className="absolute inset-0 bg-[#062052] animate-pulse" />
              )}

              {/* Cinematic Blue Gradient Scrim */}
              <div className="absolute inset-0 bg-gradient-to-r from-[#04163b]/90 via-[#04163b]/60 to-[#04163b]/25" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#04163b]/80 via-transparent to-[#04163b]/30" />
            </div>
          );
        })}
      </div>

      {/* Top Spacer */}
      <div className="pt-4 sm:pt-8 lg:pt-10" />

      {/* Left-Aligned Light-Weight Editorial Text Stack */}
      <div className="relative z-20 max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-14 py-6 sm:py-10 lg:py-12 flex-1 flex items-center">
        {slides.map((slide, index) => (
          <div
            key={slide.id}
            className={`max-w-3xl transition-all duration-700 ${index === currentSlide ? 'opacity-100 translate-y-0 relative' : 'opacity-0 translate-y-4 pointer-events-none absolute'}`}
          >
            {slide.subtitle && (
              <h2 className="text-sm sm:text-xl lg:text-2xl xl:text-[28px] font-light text-white/95 leading-snug mb-2 sm:mb-3">
                {slide.subtitle}
              </h2>
            )}

            <h1 className="text-3xl sm:text-5xl lg:text-[58px] xl:text-[72px] font-light text-white leading-[1.08] lg:leading-[1.03] tracking-tight mb-3.5 sm:mb-5">
              {slide.title}
            </h1>

            <p className="text-sm sm:text-lg lg:text-xl xl:text-[24px] font-light text-white/85 leading-relaxed max-w-2xl mb-6 sm:mb-8">
              {slide.description}
            </p>

            <div className="flex flex-col xs:flex-row sm:flex-wrap items-stretch xs:items-center gap-3 sm:gap-5">
              <Link
                href={slide.cta_link || "/products"}
                className="inline-flex items-center justify-center min-h-[44px] px-6 py-2.5 bg-[#0078D4] hover:bg-[#106ebe] active:scale-[0.98] text-white text-sm font-medium rounded-full transition-all text-center"
              >
                {slide.cta}
              </Link>

              {slide.cta_secondary && (
                <Link
                  href={slide.cta_secondary_link || "/contact"}
                  className="inline-flex items-center justify-center min-h-[44px] gap-1 py-2 text-sm sm:text-base font-normal text-white hover:underline"
                >
                  <span>{slide.cta_secondary}</span>
                  <span aria-hidden="true" className="text-lg leading-none">&rsaquo;</span>
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom 5-Card Quick-Jump Dock (Swipeable App Rail on Mobile & Tablet, 5-Col Grid on Desktop) */}
      <div className="relative z-20 max-w-[1440px] w-full mx-auto px-4 sm:px-8 lg:px-14 pb-6 sm:pb-8 lg:pb-10">
        <div className="flex lg:grid lg:grid-cols-5 gap-2.5 sm:gap-3.5 lg:gap-4 overflow-x-auto lg:overflow-visible snap-x snap-mandatory no-scrollbar -mx-4 px-4 sm:-mx-8 sm:px-8 lg:mx-0 lg:px-0">
          {dockItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="group min-w-[170px] sm:min-w-[200px] lg:min-w-0 min-h-[48px] snap-start bg-white/10 hover:bg-white/20 active:scale-[0.98] backdrop-blur-md rounded-[10px] sm:rounded-[8px] px-4 py-3.5 lg:px-5 lg:py-5 flex items-center justify-between gap-2.5 transition-all border border-white/10 shrink-0 lg:shrink"
            >
              <span className="text-xs sm:text-sm xl:text-[15px] font-normal text-white leading-snug whitespace-nowrap lg:whitespace-normal">
                {item.label}
              </span>
              <span className="text-white/70 group-hover:text-white group-hover:translate-y-0.5 transition-all text-xs sm:text-sm shrink-0">
                &darr;
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}