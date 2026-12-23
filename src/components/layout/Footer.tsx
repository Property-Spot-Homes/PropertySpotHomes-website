'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Phone, Mail, MapPin, ShieldCheck, Heart, Youtube, Instagram, Facebook, Linkedin, Clock } from 'lucide-react';
import Logo from '@/components/ui/Logo';
import { getFooterCompanyLinks, FooterCompanyLink } from '@/lib/api/site-settings';
import { getGlobalSettings, type GlobalSettings } from '@/lib/api/global-settings';
import { SOCIAL_LINKS } from '@/lib/constants/social';

const DEFAULT_LINKS: FooterCompanyLink[] = [
  { label: 'About Property Spot Homes', url: '/about', visible: true, sort_order: 1 },
  { label: 'Contact Us', url: '/contact', visible: true, sort_order: 2 },
  { label: 'Real Estate Blog', url: '/blog', visible: true, sort_order: 3 },
  { label: 'Careers', url: '/careers', visible: true, sort_order: 4 },
  { label: 'Privacy Policy', url: '/privacy-policy', visible: true, sort_order: 5 },
  { label: 'Cookie Policy', url: '/cookie-policy', visible: true, sort_order: 6 },
  { label: 'Terms of Service', url: '/terms', visible: true, sort_order: 7 },
  { label: 'Legal Disclaimer', url: '/disclaimer', visible: true, sort_order: 8 },
];

interface FooterProps {
  initialLinks?: FooterCompanyLink[];
  initialSettings?: GlobalSettings;
}

export function Footer({ initialLinks, initialSettings }: FooterProps = {}) {
  const [companyLinks, setCompanyLinks] = useState<FooterCompanyLink[]>(
    initialLinks && initialLinks.length > 0 ? initialLinks : DEFAULT_LINKS
  );

  const [contactInfo, setContactInfo] = useState({
    office_address:
      initialSettings?.office_address ||
      "Property Spot Homes Private Limited, Shop 12/13, 2nd Floor, The Midtown, Virar Nalasopara Link Road, Near St. Anne's High School, Sri Prastha Complex, Nalasopara West, Palghar - 401203",
    contact_phone: initialSettings?.contact_phone || '+91 7219765947',
    contact_email: initialSettings?.contact_email || 'official@propertyspothomes.com',
    business_hours: initialSettings?.business_hours || 'Mon–Sun: 10:30 AM – 7:30 PM',
    copyright_text:
      initialSettings?.copyright_text ||
      `© ${new Date().getFullYear()} Property Spot Homes. All rights reserved.`,
  });

  useEffect(() => {
    if (initialLinks !== undefined && initialSettings !== undefined) return;
    async function loadData() {
      try {
        const [links, settings] = await Promise.all([
          initialLinks ? Promise.resolve(initialLinks) : getFooterCompanyLinks(),
          initialSettings ? Promise.resolve(initialSettings) : getGlobalSettings(),
        ]);
        if (links && links.length > 0) {
          setCompanyLinks(links);
        }
        if (settings && Object.keys(settings).length > 0) {
          setContactInfo((prev) => ({
            ...prev,
            office_address: settings.office_address || prev.office_address,
            contact_phone: settings.contact_phone || prev.contact_phone,
            contact_email: settings.contact_email || prev.contact_email,
            business_hours: settings.business_hours || prev.business_hours,
            copyright_text: settings.copyright_text || prev.copyright_text,
          }));
        }
      } catch (err) {
        console.error('[Footer] Failed to load settings:', err);
      }
    }
    loadData();
  }, [initialLinks, initialSettings]);

  return (
    <footer className="bg-ink text-gray-300 pt-16 pb-8 border-t border-gray-800">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-gray-800">
          {/* Column 1 & 2: Brand Info */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <Logo className="h-10 sm:h-12 w-auto grayscale brightness-200 group-hover:grayscale-0 group-hover:brightness-100 transition-all duration-300" />
            </Link>

            <p className="text-sm text-gray-400 max-w-sm leading-relaxed">
              Property Spot Homes &quot;The Brand Never Change&quot;. Your premier hyperlocal real estate discovery platform serving the Palghar-to-Andheri corridor of Mumbai&apos;s Western Suburbs.
            </p>

            <div className="flex items-center gap-2 pt-2 text-xs text-rose-300 font-medium">
              <ShieldCheck className="h-4 w-4 text-[#FF8A6B]" />
              <span>RERA Reg. No: A041242604001 • MahaRERA Verified Partner</span>
            </div>

            <div className="flex items-center gap-3 pt-2">
              {SOCIAL_LINKS.youtube && (
                <a
                  href={SOCIAL_LINKS.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Property Spot Homes on YouTube"
                  className="w-11 h-11 rounded-full bg-gray-800 hover:bg-[#FF0000] text-gray-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              )}
              {SOCIAL_LINKS.instagram && (
                <a
                  href={SOCIAL_LINKS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Property Spot Homes on Instagram"
                  className="w-11 h-11 rounded-full bg-gray-800 hover:bg-[#dc2743] text-gray-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {SOCIAL_LINKS.facebook && (
                <a
                  href={SOCIAL_LINKS.facebook}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Property Spot Homes on Facebook"
                  className="w-11 h-11 rounded-full bg-gray-800 hover:bg-[#1877F2] text-gray-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              {SOCIAL_LINKS.linkedin && (
                <a
                  href={SOCIAL_LINKS.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Property Spot Homes on LinkedIn"
                  className="w-11 h-11 rounded-full bg-gray-800 hover:bg-[#0A66C2] text-gray-300 hover:text-white flex items-center justify-center transition-colors"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Column 3: Quick Links */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-heading">
              Quick Discovery
            </h3>
            <ul className="space-y-1 text-sm">
              <li>
                <Link href="/buy" className="inline-block py-1.5 hover:text-[#FF8A6B] transition-colors">
                  Flats for Sale
                </Link>
              </li>
              <li>
                <Link href="/rent" className="inline-block py-1.5 hover:text-[#FF8A6B] transition-colors">
                  Properties for Rent
                </Link>
              </li>
              <li>
                <Link href="/localities" className="inline-block py-1.5 hover:text-[#FF8A6B] transition-colors">
                  Explore Localities
                </Link>
              </li>
              <li>
                <Link href="/properties-in-naigaon-east" className="inline-block py-1.5 hover:text-[#FF8A6B] transition-colors">
                  Flats in Naigaon East
                </Link>
              </li>
              <li>
                <Link href="/properties-in-vasai-west" className="inline-block py-1.5 hover:text-[#FF8A6B] transition-colors">
                  Flats in Vasai West
                </Link>
              </li>
              <li>
                <Link href="/properties-in-virar-west" className="inline-block py-1.5 hover:text-[#FF8A6B] transition-colors">
                  Flats in Virar West
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Company & Legal */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-heading">
              Company
            </h3>
            <ul className="space-y-1 text-sm">
              {companyLinks.filter((l) => l.visible).map((link, idx) => (
                <li key={link.id || idx}>
                  <Link href={link.url} className="inline-block py-1.5 hover:text-[#FF8A6B] transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 5: Contact Info */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white uppercase tracking-wider font-heading">
              Reach Us
            </h3>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2.5">
                <MapPin className="h-4 w-4 text-brand-orange shrink-0 mt-1" />
                <span className="text-gray-400">
                  {contactInfo.office_address}
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-brand-orange shrink-0" />
                <a href={`tel:${contactInfo.contact_phone.replace(/\s+/g, '')}`} className="inline-flex min-h-[44px] items-center hover:text-white transition-colors">
                  {contactInfo.contact_phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-brand-orange shrink-0" />
                <a href={`mailto:${contactInfo.contact_email}`} className="inline-flex min-h-[44px] items-center hover:text-white transition-colors">
                  {contactInfo.contact_email}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="h-4 w-4 text-brand-orange shrink-0 mt-1" />
                <span className="text-gray-300">
                  {contactInfo.business_hours}
                </span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between gap-4 text-xs text-gray-400">
          <p>{contactInfo.copyright_text}</p>
          <p className="flex items-center gap-1">
            Crafted for Mumbai Western Suburbs with <Heart className="h-3.5 w-3.5 text-brand-orange fill-brand-orange" />
          </p>
        </div>
      </div>
    </footer>
  );
}
