import Hero from "@/components/Hero";
import FeaturedProducts from "@/components/FeaturedProducts";
import FeaturedServices from "@/components/FeaturedServices";
import BrandBanner from "@/components/BrandBanner";
import AboutSection from "@/components/AboutSection";
import ClientSection from "@/components/ClientSection";
import PartnerSolutionsHomeSection from "@/components/PartnerSolutionsHomeSection";
import TestimonialSection from "@/components/TestimonialSection";
import FaqSection from "@/components/FaqSection";
import FeedbackButton from "@/components/FeedbackButton";
import NeedHelpChatWidget from "@/components/NeedHelpChatWidget";
import WhatsNewPanel from "@/components/WhatsNewPanel";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "VIROS - Leading AIDC Solutions Provider | Barcode Printers, Scanners & Software",
  description: "VIROS provides cutting-edge AIDC solutions including industrial barcode printers, scanners, mobile computers, RFID readers, warehouse management software, and premium consumables. Trusted by leading brands across Manufacturing, Logistics, Retail & Healthcare.",
};

export default function Home() {
  return (
    <>
      <Hero />
      <BrandBanner />
      <FeaturedServices />
      <AboutSection />
      <FeaturedProducts />
      <PartnerSolutionsHomeSection />
      <TestimonialSection />
      <ClientSection />
      <FaqSection />

      {/* Feedback Button */}
      <FeedbackButton />

      {/* Need Help? Let's Chat Widget */}
      <NeedHelpChatWidget />

      {/* What's New Side Panel */}
      <WhatsNewPanel />
    </>
  );
}
