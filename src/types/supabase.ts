export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      admin_users: {
        Row: {
          created_at: string
          email: string
          id: string
          role: Database["public"]["Enums"]["user_role"]
        }
        Insert: {
          created_at?: string
          email: string
          id: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      blog_posts: {
        Row: {
          author: string
          category: string
          content: string
          cover_image: string | null
          cover_image_alt: string | null
          created_at: string
          excerpt: string | null
          focus_keyword: string | null
          id: string
          meta_description: string | null
          published: boolean
          read_time: number
          secondary_keywords: string[]
          seo_title: string | null
          slug: string
          tags: string[]
          title: string
          updated_at: string
        }
        Insert: {
          author?: string
          category?: string
          content: string
          cover_image?: string | null
          cover_image_alt?: string | null
          created_at?: string
          excerpt?: string | null
          focus_keyword?: string | null
          id?: string
          meta_description?: string | null
          published?: boolean
          read_time?: number
          secondary_keywords?: string[]
          seo_title?: string | null
          slug: string
          tags?: string[]
          title: string
          updated_at?: string
        }
        Update: {
          author?: string
          category?: string
          content?: string
          cover_image?: string | null
          cover_image_alt?: string | null
          created_at?: string
          excerpt?: string | null
          focus_keyword?: string | null
          id?: string
          meta_description?: string | null
          published?: boolean
          read_time?: number
          secondary_keywords?: string[]
          seo_title?: string | null
          slug?: string
          tags?: string[]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      blog_slug_redirects: {
        Row: {
          created_at: string
          id: string
          new_slug: string
          old_slug: string
          post_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          new_slug: string
          old_slug: string
          post_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          new_slug?: string
          old_slug?: string
          post_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      enquiries: {
        Row: {
          configuration: string | null
          created_at: string
          email: string | null
          id: string
          message: string | null
          mobile: string
          name: string
          project_id: string | null
          property_id: string | null
          status: Database["public"]["Enums"]["enquiry_status"]
          user_id: string | null
        }
        Insert: {
          configuration?: string | null
          created_at?: string
          email?: string | null
          id?: string
          message?: string | null
          mobile: string
          name: string
          project_id?: string | null
          property_id?: string | null
          status?: Database["public"]["Enums"]["enquiry_status"]
          user_id?: string | null
        }
        Update: {
          configuration?: string | null
          created_at?: string
          email?: string | null
          id?: string
          message?: string | null
          mobile?: string
          name?: string
          project_id?: string | null
          property_id?: string | null
          status?: Database["public"]["Enums"]["enquiry_status"]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enquiries_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      insights_cards: {
        Row: {
          card_key: string
          footer_note: string | null
          is_enabled: boolean
          show_insight_callout: boolean
          sort_order: number
          subtitle_template: string
          tint_key: string
          title: string
          updated_at: string
        }
        Insert: {
          card_key: string
          footer_note?: string | null
          is_enabled?: boolean
          show_insight_callout?: boolean
          sort_order: number
          subtitle_template?: string
          tint_key: string
          title: string
          updated_at?: string
        }
        Update: {
          card_key?: string
          footer_note?: string | null
          is_enabled?: boolean
          show_insight_callout?: boolean
          sort_order?: number
          subtitle_template?: string
          tint_key?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      insights_import_batches: {
        Row: {
          data_type: string
          filename: string
          id: string
          imported_at: string
          imported_by: string | null
          row_count: number
          source_note: string
          unit_in_file: string
        }
        Insert: {
          data_type: string
          filename: string
          id?: string
          imported_at?: string
          imported_by?: string | null
          row_count?: number
          source_note: string
          unit_in_file: string
        }
        Update: {
          data_type?: string
          filename?: string
          id?: string
          imported_at?: string
          imported_by?: string | null
          row_count?: number
          source_note?: string
          unit_in_file?: string
        }
        Relationships: []
      }
      insights_settings: {
        Row: {
          browse_fallback_text: string
          default_locality_slug: string | null
          footer_link_template: string
          heading: string
          id: string
          is_section_enabled: boolean
          min_insights_cards_for_section: number
          min_localities_for_heatmap: number
          min_published_listings_for_index: number
          subtitle: string
          tab_labels: Json
          updated_at: string
        }
        Insert: {
          browse_fallback_text?: string
          default_locality_slug?: string | null
          footer_link_template?: string
          heading?: string
          id?: string
          is_section_enabled?: boolean
          min_insights_cards_for_section?: number
          min_localities_for_heatmap?: number
          min_published_listings_for_index?: number
          subtitle?: string
          tab_labels?: Json
          updated_at?: string
        }
        Update: {
          browse_fallback_text?: string
          default_locality_slug?: string | null
          footer_link_template?: string
          heading?: string
          id?: string
          is_section_enabled?: boolean
          min_insights_cards_for_section?: number
          min_localities_for_heatmap?: number
          min_published_listings_for_index?: number
          subtitle?: string
          tab_labels?: Json
          updated_at?: string
        }
        Relationships: []
      }
      localities: {
        Row: {
          avg_price_sqft: number | null
          center_lat: number | null
          center_lng: number | null
          cover_image: string | null
          created_at: string
          created_via: string
          description: string | null
          geojson: Json | null
          id: string
          insights_sort_order: number | null
          is_featured_homepage: boolean
          listing_count: number | null
          name: string
          needs_review: boolean
          parent_area: string | null
          region: string
          seo_description: string | null
          seo_title: string | null
          show_in_insights: boolean | null
          slug: string
          updated_at: string
        }
        Insert: {
          avg_price_sqft?: number | null
          center_lat?: number | null
          center_lng?: number | null
          cover_image?: string | null
          created_at?: string
          created_via?: string
          description?: string | null
          geojson?: Json | null
          id?: string
          insights_sort_order?: number | null
          is_featured_homepage?: boolean
          listing_count?: number | null
          name: string
          needs_review?: boolean
          parent_area?: string | null
          region: string
          seo_description?: string | null
          seo_title?: string | null
          show_in_insights?: boolean | null
          slug: string
          updated_at?: string
        }
        Update: {
          avg_price_sqft?: number | null
          center_lat?: number | null
          center_lng?: number | null
          cover_image?: string | null
          created_at?: string
          created_via?: string
          description?: string | null
          geojson?: Json | null
          id?: string
          insights_sort_order?: number | null
          is_featured_homepage?: boolean
          listing_count?: number | null
          name?: string
          needs_review?: boolean
          parent_area?: string | null
          region?: string
          seo_description?: string | null
          seo_title?: string | null
          show_in_insights?: boolean | null
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          email_alerts: boolean
          updated_at: string
          user_id: string
        }
        Insert: {
          email_alerts?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          email_alerts?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      price_guide_groups: {
        Row: {
          configuration: string
          display_name: string
          id: string
          manual_avg: number | null
          manual_listing_count: number | null
          manual_max: number | null
          manual_min: number | null
          price_source_mode: Database["public"]["Enums"]["price_source_mode"]
          property_category: string
          show_listing_count: boolean
          sort_order: number
        }
        Insert: {
          configuration: string
          display_name: string
          id?: string
          manual_avg?: number | null
          manual_listing_count?: number | null
          manual_max?: number | null
          manual_min?: number | null
          price_source_mode?: Database["public"]["Enums"]["price_source_mode"]
          property_category: string
          show_listing_count?: boolean
          sort_order?: number
        }
        Update: {
          configuration?: string
          display_name?: string
          id?: string
          manual_avg?: number | null
          manual_listing_count?: number | null
          manual_max?: number | null
          manual_min?: number | null
          price_source_mode?: Database["public"]["Enums"]["price_source_mode"]
          property_category?: string
          show_listing_count?: boolean
          sort_order?: number
        }
        Relationships: []
      }
      properties: {
        Row: {
          amenities: Json | null
          carpet_area_sqft: number
          category: string
          configuration: string | null
          created_at: string
          id: string
          listing_type: string
          locality_id: string | null
          map_lat: number | null
          map_lng: number | null
          price: number
          project_id: string | null
          slug: string
          sort_order: number
          status: Database["public"]["Enums"]["property_status"]
          title: string
          unit_label: string | null
          updated_at: string
          use_custom_media: boolean
          video_url: string | null
        }
        Insert: {
          amenities?: Json | null
          carpet_area_sqft: number
          category: string
          configuration?: string | null
          created_at?: string
          id?: string
          listing_type: string
          locality_id?: string | null
          map_lat?: number | null
          map_lng?: number | null
          price: number
          project_id?: string | null
          slug: string
          sort_order?: number
          status?: Database["public"]["Enums"]["property_status"]
          title: string
          unit_label?: string | null
          updated_at?: string
          use_custom_media?: boolean
          video_url?: string | null
        }
        Update: {
          amenities?: Json | null
          carpet_area_sqft?: number
          category?: string
          configuration?: string | null
          created_at?: string
          id?: string
          listing_type?: string
          locality_id?: string | null
          map_lat?: number | null
          map_lng?: number | null
          price?: number
          project_id?: string | null
          slug?: string
          sort_order?: number
          status?: Database["public"]["Enums"]["property_status"]
          title?: string
          unit_label?: string | null
          updated_at?: string
          use_custom_media?: boolean
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "properties_locality_id_fkey"
            columns: ["locality_id"]
            isOneToOne: false
            referencedRelation: "localities"
            referencedColumns: ["id"]
          },
        ]
      }
      property_media: {
        Row: {
          created_at: string
          id: string
          property_id: string | null
          sort_order: number
          type: Database["public"]["Enums"]["media_type"]
          url: string
        }
        Insert: {
          created_at?: string
          id?: string
          property_id?: string | null
          sort_order?: number
          type?: Database["public"]["Enums"]["media_type"]
          url: string
        }
        Update: {
          created_at?: string
          id?: string
          property_id?: string | null
          sort_order?: number
          type?: Database["public"]["Enums"]["media_type"]
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "property_media_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_properties: {
        Row: {
          created_at: string
          id: string
          property_id: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          property_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          property_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "saved_properties_property_id_fkey"
            columns: ["property_id"]
            isOneToOne: false
            referencedRelation: "properties"
            referencedColumns: ["id"]
          },
        ]
      }
      saved_searches: {
        Row: {
          created_at: string
          filters: Json
          id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          filters: Json
          id?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          filters?: Json
          id?: string
          user_id?: string | null
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          id: string
          label: string
          sort_order: number
          url: string
          visible: boolean
        }
        Insert: {
          id?: string
          label: string
          sort_order?: number
          url: string
          visible?: boolean
        }
        Update: {
          id?: string
          label?: string
          sort_order?: number
          url?: string
          visible?: boolean
        }
        Relationships: []
      }
      footer_links: {
        Row: {
          id: string
          label: string
          sort_order: number
          url: string
          visible: boolean
        }
        Insert: {
          id?: string
          label: string
          sort_order?: number
          url: string
          visible?: boolean
        }
        Update: {
          id?: string
          label?: string
          sort_order?: number
          url?: string
          visible?: boolean
        }
        Relationships: []
      }
      global_settings: {
        Row: {
          key: string
          updated_at: string
          value: string | null
        }
        Insert: {
          key: string
          updated_at?: string
          value?: string | null
        }
        Update: {
          key?: string
          updated_at?: string
          value?: string | null
        }
        Relationships: []
      }
      faqs: {
        Row: {
          answer: string
          created_at: string
          id: string
          is_visible: boolean
          question: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          answer: string
          created_at?: string
          id?: string
          is_visible?: boolean
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          is_visible?: boolean
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      property_categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_visible: boolean
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_visible?: boolean
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_visible?: boolean
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      social_videos: {
        Row: {
          created_at: string
          id: string
          is_visible: boolean
          likes_count: string | null
          platform: string
          sort_order: number
          thumbnail_url: string | null
          title: string
          updated_at: string
          video_url: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_visible?: boolean
          likes_count?: string | null
          platform: string
          sort_order?: number
          thumbnail_url?: string | null
          title: string
          updated_at?: string
          video_url: string
        }
        Update: {
          created_at?: string
          id?: string
          is_visible?: boolean
          likes_count?: string | null
          platform?: string
          sort_order?: number
          thumbnail_url?: string | null
          title?: string
          updated_at?: string
          video_url?: string
        }
        Relationships: []
      }
      job_postings: {
        Row: {
          created_at: string
          department: string
          description: string
          id: string
          is_active: boolean
          location: string
          requirements: string[]
          salary_range: string | null
          title: string
          type: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          department: string
          description: string
          id?: string
          is_active?: boolean
          location?: string
          requirements?: string[]
          salary_range?: string | null
          title: string
          type?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          department?: string
          description?: string
          id?: string
          is_active?: boolean
          location?: string
          requirements?: string[]
          salary_range?: string | null
          title?: string
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      support_tickets: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string
          name: string
          priority: string
          status: string
          subject: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message: string
          name: string
          priority?: string
          status?: string
          subject: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          priority?: string
          status?: string
          subject?: string
          updated_at?: string
        }
        Relationships: []
      }
      developers: {
        Row: {
          created_at: string
          description: string | null
          established_year: number | null
          id: string
          is_featured: boolean
          is_published: boolean
          is_sample: boolean
          logo_url: string | null
          name: string
          price_max: number | null
          price_min: number | null
          primary_locality_slug: string | null
          project_count: number
          slug: string
          updated_at: string
          website: string | null
          years_experience: number
        }
        Insert: {
          created_at?: string
          description?: string | null
          established_year?: number | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          is_sample?: boolean
          logo_url?: string | null
          name: string
          price_max?: number | null
          price_min?: number | null
          primary_locality_slug?: string | null
          project_count?: number
          slug: string
          updated_at?: string
          website?: string | null
          years_experience?: number
        }
        Update: {
          created_at?: string
          description?: string | null
          established_year?: number | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          is_sample?: boolean
          logo_url?: string | null
          name?: string
          price_max?: number | null
          price_min?: number | null
          primary_locality_slug?: string | null
          project_count?: number
          slug?: string
          updated_at?: string
          website?: string | null
          years_experience?: number
        }
        Relationships: []
      }
      projects: {
        Row: {
          amenities: Json
          category: string
          city: string
          created_at: string
          description: string | null
          developer_id: string | null
          full_address: string | null
          google_maps_link: string | null
          id: string
          is_featured: boolean
          is_published: boolean
          is_sample: boolean
          listing_type: string
          locality_id: string | null
          locality_slug: string
          map_lat: number | null
          map_lng: number | null
          name: string
          pincode: string | null
          possession_date: string | null
          price_max: number | null
          price_min: number | null
          rera_no: string | null
          slug: string
          sort_order: number
          state: string
          status: string
          total_floors: number | null
          updated_at: string
          video_url: string | null
          wizard_step: number
        }
        Insert: {
          amenities?: Json
          category?: string
          city?: string
          created_at?: string
          description?: string | null
          developer_id?: string | null
          full_address?: string | null
          google_maps_link?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          is_sample?: boolean
          listing_type?: string
          locality_id?: string | null
          locality_slug: string
          map_lat?: number | null
          map_lng?: number | null
          name: string
          pincode?: string | null
          possession_date?: string | null
          price_max?: number | null
          price_min?: number | null
          rera_no?: string | null
          slug: string
          sort_order?: number
          state?: string
          status?: string
          total_floors?: number | null
          updated_at?: string
          video_url?: string | null
          wizard_step?: number
        }
        Update: {
          amenities?: Json
          category?: string
          city?: string
          created_at?: string
          description?: string | null
          developer_id?: string | null
          full_address?: string | null
          google_maps_link?: string | null
          id?: string
          is_featured?: boolean
          is_published?: boolean
          is_sample?: boolean
          listing_type?: string
          locality_id?: string | null
          locality_slug?: string
          map_lat?: number | null
          map_lng?: number | null
          name?: string
          pincode?: string | null
          possession_date?: string | null
          price_max?: number | null
          price_min?: number | null
          rera_no?: string | null
          slug?: string
          sort_order?: number
          state?: string
          status?: string
          total_floors?: number | null
          updated_at?: string
          video_url?: string | null
          wizard_step?: number
        }
        Relationships: []
      }
      media_assets: {
        Row: {
          created_at: string
          created_by: string | null
          height: number | null
          id: string
          kind: Database["public"]["Enums"]["media_type"]
          mime_type: string
          public_url: string
          r2_key: string
          sha256: string | null
          size_bytes: number
          thumbnail_r2_key: string | null
          thumbnail_url: string | null
          width: number | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          height?: number | null
          id?: string
          kind: Database["public"]["Enums"]["media_type"]
          mime_type: string
          public_url: string
          r2_key: string
          sha256?: string | null
          size_bytes: number
          thumbnail_r2_key?: string | null
          thumbnail_url?: string | null
          width?: number | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          height?: number | null
          id?: string
          kind?: Database["public"]["Enums"]["media_type"]
          mime_type?: string
          public_url?: string
          r2_key?: string
          sha256?: string | null
          size_bytes?: number
          thumbnail_r2_key?: string | null
          thumbnail_url?: string | null
          width?: number | null
        }
        Relationships: []
      }
      project_media_assets: {
        Row: {
          asset_id: string
          category: string
          created_at: string
          id: string
          project_id: string
          sort_order: number
        }
        Insert: {
          asset_id: string
          category: string
          created_at?: string
          id?: string
          project_id: string
          sort_order?: number
        }
        Update: {
          asset_id?: string
          category?: string
          created_at?: string
          id?: string
          project_id?: string
          sort_order?: number
        }
        Relationships: []
      }
      property_media_assets: {
        Row: {
          asset_id: string
          category: string
          created_at: string
          id: string
          property_id: string
          sort_order: number
        }
        Insert: {
          asset_id: string
          category: string
          created_at?: string
          id?: string
          property_id: string
          sort_order?: number
        }
        Update: {
          asset_id?: string
          category?: string
          created_at?: string
          id?: string
          property_id?: string
          sort_order?: number
        }
        Relationships: []
      }
      price_snapshots: {
        Row: {
          avg_price_psf: number
          created_at: string
          id: string
          is_sample: boolean
          listing_count: number
          locality_id: string | null
          locality_slug: string
          median_price_psf: number
          quarter: string
          quarter_label: string
          quarter_start: string
          source: string
          updated_at: string
        }
        Insert: {
          avg_price_psf: number
          created_at?: string
          id?: string
          is_sample?: boolean
          listing_count?: number
          locality_id?: string | null
          locality_slug: string
          median_price_psf: number
          quarter: string
          quarter_label: string
          quarter_start: string
          source?: string
          updated_at?: string
        }
        Update: {
          avg_price_psf?: number
          created_at?: string
          id?: string
          is_sample?: boolean
          listing_count?: number
          locality_id?: string | null
          locality_slug?: string
          median_price_psf?: number
          quarter?: string
          quarter_label?: string
          quarter_start?: string
          source?: string
          updated_at?: string
        }
        Relationships: []
      }
      registrations: {
        Row: {
          avg_rate_psf: number
          created_at: string
          gross_value: number
          id: string
          import_batch_id: string | null
          imported_at: string | null
          imported_by: string | null
          is_sample: boolean
          locality_id: string | null
          locality_slug: string
          period_end: string
          period_start: string
          source: string
          transactions: number
          updated_at: string
        }
        Insert: {
          avg_rate_psf?: number
          created_at?: string
          gross_value?: number
          id?: string
          import_batch_id?: string | null
          imported_at?: string | null
          imported_by?: string | null
          is_sample?: boolean
          locality_id?: string | null
          locality_slug: string
          period_end: string
          period_start: string
          source?: string
          transactions?: number
          updated_at?: string
        }
        Update: {
          avg_rate_psf?: number
          created_at?: string
          gross_value?: number
          id?: string
          import_batch_id?: string | null
          imported_at?: string | null
          imported_by?: string | null
          is_sample?: boolean
          locality_id?: string | null
          locality_slug?: string
          period_end?: string
          period_start?: string
          source?: string
          transactions?: number
          updated_at?: string
        }
        Relationships: []
      }
      ready_reckoner_rates: {
        Row: {
          created_at: string
          id: string
          import_batch_id: string | null
          imported_at: string | null
          imported_by: string | null
          is_sample: boolean
          locality_id: string | null
          locality_slug: string
          rate_psf: number
          source: string
          updated_at: string
          year: number
          zone_code: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          import_batch_id?: string | null
          imported_at?: string | null
          imported_by?: string | null
          is_sample?: boolean
          locality_id?: string | null
          locality_slug: string
          rate_psf: number
          source?: string
          updated_at?: string
          year: number
          zone_code?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          import_batch_id?: string | null
          imported_at?: string | null
          imported_by?: string | null
          is_sample?: boolean
          locality_id?: string | null
          locality_slug?: string
          rate_psf?: number
          source?: string
          updated_at?: string
          year?: number
          zone_code?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      save_property_with_locality: {
        Args: {
          p_locality: Json
          p_property: Json
          p_media?: Json
        }
        Returns: Json
      }
      save_project_with_configs: {
        Args: {
          p_project: Json
          p_locality?: Json | null
          p_project_media?: Json
          p_configs?: Json
          p_sync_removed_configs?: boolean
        }
        Returns: Json
      }
      get_media_asset_ref_count: {
        Args: {
          p_asset_id: string
        }
        Returns: number
      }
      get_grouped_public_listings: {
        Args: {
          p_listing_type?: string | null
          p_locality_id?: string | null
          p_configuration?: string | null
          p_category?: string | null
          p_possession?: string | null
          p_min_price?: number | null
          p_max_price?: number | null
          p_min_area?: number | null
          p_max_area?: number | null
          p_furnishing?: string | null
          p_parking?: string | null
          p_min_bathrooms?: number | null
          p_sale_type?: string | null
          p_is_featured?: boolean | null
          p_query?: string | null
          p_sort_by?: string
          p_page?: number
          p_page_size?: number
        }
        Returns: {
          group_key: string
          is_project: boolean
          project_id: string | null
          property_id: string
          slug: string
          title: string
          configurations: string[] | null
          matching_config_count: number
          min_price: number
          max_price: number
          min_carpet_area: number
          max_carpet_area: number
          floor: number
          total_floors: number
          cover_image: string
          locality_id: string | null
          locality_name: string
          locality_slug: string
          region: string
          listing_type: string
          category: string
          possession_status: string
          rera_number: string
          status: string
          is_featured: boolean
          created_at: string
          total_count: number
        }[]
      }
    }
    Enums: {
      enquiry_status:
        | "new"
        | "contracted"
        | "site_visit_scheduled"
        | "closed"
        | "spam"
      media_type: "image" | "video" | "document"
      price_source_mode: "auto" | "manual"
      property_status: "draft" | "published" | "sold" | "rented" | "unpublished"
      user_role: "owner" | "editor"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      enquiry_status: [
        "new",
        "contracted",
        "site_visit_scheduled",
        "closed",
        "spam",
      ],
      media_type: ["image", "video", "document"],
      price_source_mode: ["auto", "manual"],
      property_status: ["draft", "published", "sold", "rented", "unpublished"],
      user_role: ["owner", "editor"],
    },
  },
} as const
