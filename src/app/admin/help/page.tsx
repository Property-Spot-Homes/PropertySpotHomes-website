'use client';

import React, { useState } from 'react';
import { Search, Book, MessageSquare, Settings, Shield, Building2, MapPin, Users, ChevronRight } from 'lucide-react';
import { Card } from '@/components/ui/Card';

const helpTopics = [
  {
    category: 'Getting Started',
    icon: Book,
    color: 'text-brand-orange bg-brand-orange/10',
    articles: [
      'How to add a new property listing',
      'Setting up your admin profile',
      'Understanding the dashboard metrics',
      'Managing your first enquiry',
    ]
  },
  {
    category: 'Properties',
    icon: Building2,
    color: 'text-blue-600 bg-blue-100',
    articles: [
      'Uploading property images and galleries',
      'Setting up RERA details correctly',
      'Managing property status (Available, Sold, Draft)',
      'Editing and archiving old listings',
    ]
  },
  {
    category: 'Leads & Enquiries',
    icon: MessageSquare,
    color: 'text-green-600 bg-green-100',
    articles: [
      'Tracking lead sources effectively',
      'Exporting enquiry data as CSV',
      'Setting up WhatsApp auto-replies',
      'Converting leads to clients',
    ]
  },
  {
    category: 'Locations',
    icon: MapPin,
    color: 'text-purple-600 bg-purple-100',
    articles: [
      'Adding and managing localities',
      'Updating average price per sq.ft',
      'Linking properties to localities',
    ]
  },
  {
    category: 'Users & Permissions',
    icon: Users,
    color: 'text-pink-600 bg-pink-100',
    articles: [
      'Admin vs User role differences',
      'Managing user accounts',
      'Resetting user passwords',
    ]
  },
  {
    category: 'Account & Security',
    icon: Shield,
    color: 'text-amber-600 bg-amber-100',
    articles: [
      'Changing your admin password',
      'Two-factor authentication setup',
      'Account recovery options',
    ]
  },
];

export default function AdminHelpPage() {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredTopics = helpTopics.map(topic => ({
    ...topic,
    articles: topic.articles.filter(a => a.toLowerCase().includes(searchTerm.toLowerCase()))
  })).filter(topic => 
    searchTerm === '' || topic.articles.length > 0 || topic.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-2xl font-bold text-ink">Help Center</h1>
        <p className="text-body text-sm mt-1">Find answers and learn how to use Property Spot Homes Admin</p>
      </div>

      {/* Search */}
      <div className="relative max-w-xl mx-auto">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
        <input
          type="text"
          placeholder="Search help articles..."
          className="w-full pl-12 pr-4 py-3.5 bg-white border border-border rounded-xl text-sm focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 transition-colors shadow-sm"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {/* Topic Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredTopics.map((topic) => (
          <Card key={topic.category} hoverEffect={false} className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className={`p-2 rounded-lg ${topic.color}`}>
                <topic.icon className="w-5 h-5" />
              </div>
              <h2 className="text-lg font-bold text-ink">{topic.category}</h2>
            </div>
            <ul className="space-y-1">
              {topic.articles.map((article, idx) => (
                <li key={idx}>
                  <button className="w-full flex items-center justify-between px-3 py-2.5 text-sm text-body hover:text-brand-orange hover:bg-surface rounded-lg transition-colors text-left group">
                    <span>{article}</span>
                    <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
    </div>
  );
}
