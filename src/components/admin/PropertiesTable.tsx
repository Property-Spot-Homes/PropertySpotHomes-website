'use client';

import React, { useState, useTransition } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Search, Plus, Edit, Trash2, ExternalLink, AlertTriangle } from 'lucide-react';
import { Property, PropertyStatus } from '@/lib/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { deleteProperty } from '@/lib/api/properties';
import { isConfiguredNextImageSrc } from '@/lib/utils/property-gallery';

interface PropertiesTableProps {
  initialProperties: Property[];
}

export function PropertiesTable({ initialProperties }: PropertiesTableProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const [properties, setProperties] = useState<Property[]>(initialProperties);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Deletion modal state
  const [propertyToDelete, setPropertyToDelete] = useState<Property | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filteredProperties = properties.filter((p) => {
    const matchesSearch =
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.locality_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.configuration.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusCount = (status: string) => {
    if (status === 'all') return properties.length;
    return properties.filter((p) => p.status === status).length;
  };

  const handleDeleteConfirm = async () => {
    if (!propertyToDelete) return;
    setIsDeleting(true);

    try {
      const res = await deleteProperty(propertyToDelete.id);
      if (res.success) {
        setProperties((prev) => prev.filter((p) => p.id !== propertyToDelete.id));
        toast({
          title: 'Property Deleted',
          description: `"${propertyToDelete.title}" has been removed.`,
          type: 'success',
        });
        setPropertyToDelete(null);
      } else {
        toast({
          title: 'Delete Failed',
          description: res.error || 'Could not delete property.',
          type: 'error',
        });
      }
    } catch (err: any) {
      toast({
        title: 'Error',
        description: err.message || 'Something went wrong.',
        type: 'error',
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-ink">Properties</h1>
          <p className="text-body text-sm mt-1">Manage verified property listings across the corridor</p>
        </div>
        <Link href="/admin/properties/new">
          <Button variant="primary">
            <Plus className="w-4 h-4 mr-2" />
            Add Property
          </Button>
        </Link>
      </div>

      {/* Quick Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {['all', 'published', 'available', 'sold', 'rented', 'draft'].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors ${
              statusFilter === status
                ? 'bg-brand-orange text-white'
                : 'bg-surface text-body hover:bg-surface/80 hover:text-ink border border-border'
            }`}
          >
            {status} ({getStatusCount(status)})
          </button>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-lg border border-border">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted" />
          <input
            type="text"
            placeholder="Search by title, locality, or configuration..."
            className="w-full pl-9 pr-4 py-2 bg-surface border border-transparent rounded-md text-sm focus:outline-none focus:border-brand-orange focus:bg-white transition-colors"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="text-xs text-muted">
          Showing <span className="font-semibold text-ink">{filteredProperties.length}</span> of{' '}
          <span className="font-semibold text-ink">{properties.length}</span> listings
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-white rounded-lg border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-surface text-ink font-semibold border-b border-border">
              <tr>
                <th className="px-6 py-4">Property</th>
                <th className="px-6 py-4">Price</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Category & Config</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredProperties.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-16 text-center">
                    <div className="flex flex-col items-center justify-center">
                      <div className="w-16 h-16 bg-surface rounded-full flex items-center justify-center mb-4">
                        <Search className="w-8 h-8 text-muted" />
                      </div>
                      <p className="text-ink font-semibold">No properties found.</p>
                      <p className="text-body text-sm mt-1">Try adjusting your search query or filter pills.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredProperties.map((property) => (
                  <tr key={property.id} className="hover:bg-surface/50 transition-colors">
                    <td className="px-6 py-4 font-medium text-ink">
                      <div className="flex items-center gap-3">
                        <div className="relative w-12 h-12 rounded-lg bg-gray-100 overflow-hidden shrink-0 border border-border">
                          {property.cover_image ? (
                            <Image
                              src={property.cover_image}
                              alt={property.title}
                              fill
                              unoptimized={!isConfiguredNextImageSrc(property.cover_image)}
                              className="object-cover"
                              sizes="48px"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xs text-muted">
                              No img
                            </div>
                          )}
                        </div>
                        <div className="min-w-0 max-w-xs sm:max-w-sm">
                          <p className="font-semibold text-ink truncate" title={property.title}>
                            {property.title}
                          </p>
                          <p className="text-xs text-body flex items-center gap-1.5 mt-0.5">
                            <span>{property.carpet_area_sqft} sq.ft</span>
                            <span>•</span>
                            <span className="capitalize">{property.listing_type}</span>
                            {property.is_featured && (
                              <>
                                <span>•</span>
                                <span className="text-brand-orange font-bold text-[10px] uppercase">Featured</span>
                              </>
                            )}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap font-semibold text-ink">
                      {property.price_display}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-body">
                      {property.locality_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-body">
                      <span className="font-medium text-ink">{property.configuration}</span>
                      <span className="text-xs text-muted block">{property.category}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge variant={property.status}>{property.status}</Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/property/${property.slug}`}
                          target="_blank"
                          className="p-2 text-muted hover:text-ink hover:bg-surface rounded-md transition-colors"
                          title="View Live Listing"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/admin/properties/${property.id}`}
                          className="p-2 text-muted hover:text-brand-orange hover:bg-brand-orange/10 rounded-md transition-colors"
                          title="Edit Property"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => setPropertyToDelete(property)}
                          className="p-2 text-muted hover:text-error hover:bg-error/10 rounded-md transition-colors"
                          title="Delete Property"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={!!propertyToDelete}
        onClose={() => !isDeleting && setPropertyToDelete(null)}
        title="Delete Property"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 p-4 bg-error-light/30 border border-error/20 rounded-lg text-error">
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">Are you sure you want to delete this property?</p>
              <p className="mt-1 text-ink font-medium">&quot;{propertyToDelete?.title}&quot;</p>
              <p className="mt-1 text-xs text-body">
                This will permanently delete the property record and its media attachments. This action cannot be undone.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              variant="outline"
              onClick={() => setPropertyToDelete(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              className="bg-error hover:bg-error/90 text-white"
              onClick={handleDeleteConfirm}
              isLoading={isDeleting}
            >
              {isDeleting ? 'Deleting...' : 'Delete Property'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
