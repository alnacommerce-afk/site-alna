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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      price_alerts: {
        Row: {
          created_at: string
          id: string
          kind: string
          message: string
          resolved: boolean
          variant_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          kind?: string
          message?: string
          resolved?: boolean
          variant_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          message?: string
          resolved?: boolean
          variant_id?: string | null
        }
        Relationships: []
      }
      price_history: {
        Row: {
          applied: boolean
          compare_after_cents: number | null
          compare_before_cents: number | null
          cost_cents: number | null
          created_at: string
          extra_cost_cents: number | null
          freight_cost_cents: number | null
          id: string
          origin: string
          params: Json
          price_after_cents: number | null
          price_before_cents: number | null
          sku: string | null
          variant_id: string
        }
        Insert: {
          applied?: boolean
          compare_after_cents?: number | null
          compare_before_cents?: number | null
          cost_cents?: number | null
          created_at?: string
          extra_cost_cents?: number | null
          freight_cost_cents?: number | null
          id?: string
          origin?: string
          params?: Json
          price_after_cents?: number | null
          price_before_cents?: number | null
          sku?: string | null
          variant_id?: string
        }
        Update: {
          applied?: boolean
          compare_after_cents?: number | null
          compare_before_cents?: number | null
          cost_cents?: number | null
          created_at?: string
          extra_cost_cents?: number | null
          freight_cost_cents?: number | null
          id?: string
          origin?: string
          params?: Json
          price_after_cents?: number | null
          price_before_cents?: number | null
          sku?: string | null
          variant_id?: string
        }
        Relationships: []
      }
      price_proposals: {
        Row: {
          created_at: string
          current_price_cents: number | null
          decided_at: string | null
          delta_pct: number | null
          id: string
          params: Json
          proposed_compare_cents: number | null
          proposed_price_cents: number
          reason: string | null
          status: string
          variant_id: string
        }
        Insert: {
          created_at?: string
          current_price_cents?: number | null
          decided_at?: string | null
          delta_pct?: number | null
          id?: string
          params?: Json
          proposed_compare_cents?: number | null
          proposed_price_cents?: number
          reason?: string | null
          status?: string
          variant_id?: string
        }
        Update: {
          created_at?: string
          current_price_cents?: number | null
          decided_at?: string | null
          delta_pct?: number | null
          id?: string
          params?: Json
          proposed_compare_cents?: number | null
          proposed_price_cents?: number
          reason?: string | null
          status?: string
          variant_id?: string
        }
        Relationships: []
      }
      price_settings: {
        Row: {
          auto_apply_prices: boolean
          id: string
          updated_at: string
        }
        Insert: {
          auto_apply_prices?: boolean
          id?: string
          updated_at?: string
        }
        Update: {
          auto_apply_prices?: boolean
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      abandoned_carts: {
        Row: {
          consented_at: string
          created_at: string
          email: string
          id: string
          item_count: number
          items: Json
          last_activity_at: string
          phone: string | null
          recovered_at: string | null
          recovered_order_id: string | null
          reminder_1_sent_at: string | null
          reminder_2_sent_at: string | null
          source: string | null
          stopped_at: string | null
          subtotal_cents: number
          summary: string | null
          token: string
          utm_campaign: string | null
          whatsapp_contacted_at: string | null
        }
        Insert: {
          consented_at?: string
          created_at?: string
          email: string
          id?: string
          item_count?: number
          items?: Json
          last_activity_at?: string
          phone?: string | null
          recovered_at?: string | null
          recovered_order_id?: string | null
          reminder_1_sent_at?: string | null
          reminder_2_sent_at?: string | null
          source?: string | null
          stopped_at?: string | null
          subtotal_cents?: number
          summary?: string | null
          token?: string
          utm_campaign?: string | null
          whatsapp_contacted_at?: string | null
        }
        Update: {
          consented_at?: string
          created_at?: string
          email?: string
          id?: string
          item_count?: number
          items?: Json
          last_activity_at?: string
          phone?: string | null
          recovered_at?: string | null
          recovered_order_id?: string | null
          reminder_1_sent_at?: string | null
          reminder_2_sent_at?: string | null
          source?: string | null
          stopped_at?: string | null
          subtotal_cents?: number
          summary?: string | null
          token?: string
          utm_campaign?: string | null
          whatsapp_contacted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "abandoned_carts_recovered_order_id_fkey"
            columns: ["recovered_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_handoff: {
        Row: {
          commit_ref: string | null
          computador: string
          id: string
          pendencias: Json
          registrado_em: string
          resumo: string
        }
        Insert: {
          commit_ref?: string | null
          computador: string
          id?: string
          pendencias?: Json
          registrado_em?: string
          resumo: string
        }
        Update: {
          commit_ref?: string | null
          computador?: string
          id?: string
          pendencias?: Json
          registrado_em?: string
          resumo?: string
        }
        Relationships: []
      }
      agent_task: {
        Row: {
          atualizado_em: string
          commit_ref: string | null
          computador: string | null
          criado_em: string
          dono: string | null
          id: string
          publicado_em: string | null
          setor: string
          status: string
          titulo: string
        }
        Insert: {
          atualizado_em?: string
          commit_ref?: string | null
          computador?: string | null
          criado_em?: string
          dono?: string | null
          id?: string
          publicado_em?: string | null
          setor: string
          status: string
          titulo: string
        }
        Update: {
          atualizado_em?: string
          commit_ref?: string | null
          computador?: string | null
          criado_em?: string
          dono?: string | null
          id?: string
          publicado_em?: string | null
          setor?: string
          status?: string
          titulo?: string
        }
        Relationships: []
      }
      blocked_emails: {
        Row: {
          criado_em: string
          email: string
          motivo: string | null
        }
        Insert: {
          criado_em?: string
          email: string
          motivo?: string | null
        }
        Update: {
          criado_em?: string
          email?: string
          motivo?: string | null
        }
        Relationships: []
      }
      categories: {
        Row: {
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          name: string
          parent_id: string | null
          position: number
          seo_description: string | null
          seo_title: string | null
          slug: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          name: string
          parent_id?: string | null
          position?: number
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          name?: string
          parent_id?: string | null
          position?: number
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      coupons: {
        Row: {
          active: boolean
          alerted_1_at: string | null
          alerted_5_at: string | null
          auto_generated: boolean
          code: string
          created_at: string
          discount_percent: number
          id: string
          is_model: boolean
          max_uses: number | null
          min_order_cents: number
          model_label: string | null
          model_note: string | null
          personal_for_email: string | null
          show_on_site: boolean
          source_coupon_id: string | null
          uses_count: number
          valid_from: string | null
          valid_until: string | null
        }
        Insert: {
          active?: boolean
          alerted_1_at?: string | null
          alerted_5_at?: string | null
          auto_generated?: boolean
          code: string
          created_at?: string
          discount_percent: number
          id?: string
          is_model?: boolean
          max_uses?: number | null
          min_order_cents?: number
          model_label?: string | null
          model_note?: string | null
          personal_for_email?: string | null
          show_on_site?: boolean
          source_coupon_id?: string | null
          uses_count?: number
          valid_from?: string | null
          valid_until?: string | null
        }
        Update: {
          active?: boolean
          alerted_1_at?: string | null
          alerted_5_at?: string | null
          auto_generated?: boolean
          code?: string
          created_at?: string
          discount_percent?: number
          id?: string
          is_model?: boolean
          max_uses?: number | null
          min_order_cents?: number
          model_label?: string | null
          model_note?: string | null
          personal_for_email?: string | null
          show_on_site?: boolean
          source_coupon_id?: string | null
          uses_count?: number
          valid_from?: string | null
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "coupons_source_coupon_id_fkey"
            columns: ["source_coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      data_requests: {
        Row: {
          created_at: string
          details: string | null
          email: string
          id: string
          name: string
          phone: string | null
          protocol: string
          request_type: string
          responded_at: string | null
          status: string
        }
        Insert: {
          created_at?: string
          details?: string | null
          email: string
          id?: string
          name: string
          phone?: string | null
          protocol?: string
          request_type: string
          responded_at?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          details?: string | null
          email?: string
          id?: string
          name?: string
          phone?: string | null
          protocol?: string
          request_type?: string
          responded_at?: string | null
          status?: string
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error: string | null
          from_email: string
          html: string | null
          id: string
          provider_id: string | null
          status: string
          subject: string
          template: string | null
          to_email: string
        }
        Insert: {
          created_at?: string
          error?: string | null
          from_email: string
          html?: string | null
          id?: string
          provider_id?: string | null
          status: string
          subject: string
          template?: string | null
          to_email: string
        }
        Update: {
          created_at?: string
          error?: string | null
          from_email?: string
          html?: string | null
          id?: string
          provider_id?: string | null
          status?: string
          subject?: string
          template?: string | null
          to_email?: string
        }
        Relationships: []
      }
      email_suppressions: {
        Row: {
          email: string
          unsubscribed_at: string
        }
        Insert: {
          email: string
          unsubscribed_at?: string
        }
        Update: {
          email?: string
          unsubscribed_at?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          coupon_id: string | null
          featured_product_ids: string[]
          html_body: string
          id: string
          subject: string
          updated_at: string
        }
        Insert: {
          coupon_id?: string | null
          featured_product_ids?: string[]
          html_body: string
          id: string
          subject: string
          updated_at?: string
        }
        Update: {
          coupon_id?: string | null
          featured_product_ids?: string[]
          html_body?: string
          id?: string
          subject?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "email_templates_coupon_id_fkey"
            columns: ["coupon_id"]
            isOneToOne: false
            referencedRelation: "coupons"
            referencedColumns: ["id"]
          },
        ]
      }
      google_review_stats: {
        Row: {
          id: string
          star_1: number
          star_2: number
          star_3: number
          star_4: number
          star_5: number
          updated_at: string
        }
        Insert: {
          id?: string
          star_1?: number
          star_2?: number
          star_3?: number
          star_4?: number
          star_5?: number
          updated_at?: string
        }
        Update: {
          id?: string
          star_1?: number
          star_2?: number
          star_3?: number
          star_4?: number
          star_5?: number
          updated_at?: string
        }
        Relationships: []
      }
      integration_connections: {
        Row: {
          id: string
          label: string
          notes: string | null
          public_config: Json
          secret_id: string | null
          status: string
          updated_at: string
        }
        Insert: {
          id: string
          label: string
          notes?: string | null
          public_config?: Json
          secret_id?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          id?: string
          label?: string
          notes?: string | null
          public_config?: Json
          secret_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      leads: {
        Row: {
          created_at: string
          email: string
          id: string
          message: string | null
          name: string
          phone: string | null
          source: Database["public"]["Enums"]["lead_source"]
          subject: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          message?: string | null
          name: string
          phone?: string | null
          source?: Database["public"]["Enums"]["lead_source"]
          subject?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          message?: string | null
          name?: string
          phone?: string | null
          source?: Database["public"]["Enums"]["lead_source"]
          subject?: string | null
        }
        Relationships: []
      }
      marketing_campaigns: {
        Row: {
          created_at: string
          id: string
          name: string
          utm_campaign: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          utm_campaign: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          utm_campaign?: string
        }
        Relationships: []
      }
      marketing_email_campaigns: {
        Row: {
          id: string
          product_count: number
          recipients: number
          sent_at: string
          subject: string
        }
        Insert: {
          id?: string
          product_count?: number
          recipients?: number
          sent_at?: string
          subject: string
        }
        Update: {
          id?: string
          product_count?: number
          recipients?: number
          sent_at?: string
          subject?: string
        }
        Relationships: []
      }
      marketing_subscribers: {
        Row: {
          email: string
          emails_sent_count: number
          name: string | null
          next_email_at: string | null
          source: string | null
          subscribed_at: string
        }
        Insert: {
          email: string
          emails_sent_count?: number
          name?: string | null
          next_email_at?: string | null
          source?: string | null
          subscribed_at?: string
        }
        Update: {
          email?: string
          emails_sent_count?: number
          name?: string | null
          next_email_at?: string | null
          source?: string | null
          subscribed_at?: string
        }
        Relationships: []
      }
      order_events: {
        Row: {
          created_at: string
          detail: string | null
          id: string
          kind: string
          occurred_at: string
          order_id: string
          title: string
        }
        Insert: {
          created_at?: string
          detail?: string | null
          id?: string
          kind: string
          occurred_at?: string
          order_id: string
          title: string
        }
        Update: {
          created_at?: string
          detail?: string | null
          id?: string
          kind?: string
          occurred_at?: string
          order_id?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_item_pricing: {
        Row: {
          card_fee_pct: number | null
          compare_at_price_cents: number | null
          cost_total_cents: number | null
          coupon_avg_pct: number | null
          created_at: string
          discount_pct: number | null
          margin_pct: number | null
          order_id: string
          order_item_id: string
          pricing_estimated: boolean
          shipping_cost_pct: number | null
          tax_rate_pct: number | null
        }
        Insert: {
          card_fee_pct?: number | null
          compare_at_price_cents?: number | null
          cost_total_cents?: number | null
          coupon_avg_pct?: number | null
          created_at?: string
          discount_pct?: number | null
          margin_pct?: number | null
          order_id: string
          order_item_id: string
          pricing_estimated?: boolean
          shipping_cost_pct?: number | null
          tax_rate_pct?: number | null
        }
        Update: {
          card_fee_pct?: number | null
          compare_at_price_cents?: number | null
          cost_total_cents?: number | null
          coupon_avg_pct?: number | null
          created_at?: string
          discount_pct?: number | null
          margin_pct?: number | null
          order_id?: string
          order_item_id?: string
          pricing_estimated?: boolean
          shipping_cost_pct?: number | null
          tax_rate_pct?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_item_pricing_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_item_pricing_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: true
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          product_title: string
          product_variant_id: string | null
          quantity: number
          sku: string | null
          unit_price_cents: number
          variant_name: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          product_title: string
          product_variant_id?: string | null
          quantity?: number
          sku?: string | null
          unit_price_cents: number
          variant_name?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          product_title?: string
          product_variant_id?: string | null
          quantity?: number
          sku?: string | null
          unit_price_cents?: number
          variant_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_variant_id_fkey"
            columns: ["product_variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_payment_snapshot: {
        Row: {
          card_fee_fixed_cents: number | null
          card_fee_pct: number | null
          created_at: string
          gateway_fee_cents: number | null
          gateway_synced_at: string | null
          net_received_cents: number | null
          order_id: string
          pix_discount_pct: number | null
        }
        Insert: {
          card_fee_fixed_cents?: number | null
          card_fee_pct?: number | null
          created_at?: string
          gateway_fee_cents?: number | null
          gateway_synced_at?: string | null
          net_received_cents?: number | null
          order_id: string
          pix_discount_pct?: number | null
        }
        Update: {
          card_fee_fixed_cents?: number | null
          card_fee_pct?: number | null
          created_at?: string
          gateway_fee_cents?: number | null
          gateway_synced_at?: string | null
          net_received_cents?: number | null
          order_id?: string
          pix_discount_pct?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "order_payment_snapshot_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          asaas_customer_id: string | null
          coupon_code: string | null
          coupon_counted_at: string | null
          created_at: string
          customer_document: string | null
          customer_email: string | null
          customer_name: string | null
          customer_phone: string | null
          delivered_at: string | null
          discount_cents: number
          id: string
          installment_count: number
          is_new_account: boolean
          label_generated_count: number
          label_pdf_url: string | null
          label_price_cents: number | null
          label_url: string | null
          melhor_envio_shipment_id: string | null
          nps_feedback: string | null
          nps_score: number | null
          nps_survey_sent_at: string | null
          nps_would_recommend: boolean | null
          payment_id: string | null
          payment_method: string | null
          payment_provider: string | null
          payment_status: string | null
          pix_regenerated_at: string | null
          pix_regenerated_count: number
          invoice_url: string | null
          posted_email_sent_at: string | null
          prepared_email_sent_at: string | null
          refused_email_sent_at: string | null
          referrer_user_id: string | null
          reminder_10min_sent_at: string | null
          reminder_24h_sent_at: string | null
          shipped_email_sent_at: string | null
          shipping_address: Json | null
          shipping_cost_cents: number | null
          status: Database["public"]["Enums"]["order_status"]
          stock_debited_at: string | null
          subtotal_cents: number
          total_cents: number
          tracking_code: string | null
          updated_at: string
          user_id: string | null
          utm_campaign: string | null
        }
        Insert: {
          asaas_customer_id?: string | null
          coupon_code?: string | null
          coupon_counted_at?: string | null
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          discount_cents?: number
          id?: string
          installment_count?: number
          is_new_account?: boolean
          label_generated_count?: number
          label_pdf_url?: string | null
          label_price_cents?: number | null
          label_url?: string | null
          melhor_envio_shipment_id?: string | null
          nps_feedback?: string | null
          nps_score?: number | null
          nps_survey_sent_at?: string | null
          nps_would_recommend?: boolean | null
          payment_id?: string | null
          payment_method?: string | null
          payment_provider?: string | null
          payment_status?: string | null
          pix_regenerated_at?: string | null
          pix_regenerated_count?: number
          invoice_url?: string | null
          posted_email_sent_at?: string | null
          prepared_email_sent_at?: string | null
          refused_email_sent_at?: string | null
          referrer_user_id?: string | null
          reminder_10min_sent_at?: string | null
          reminder_24h_sent_at?: string | null
          shipped_email_sent_at?: string | null
          shipping_address?: Json | null
          shipping_cost_cents?: number | null
          status?: Database["public"]["Enums"]["order_status"]
          stock_debited_at?: string | null
          subtotal_cents?: number
          total_cents?: number
          tracking_code?: string | null
          updated_at?: string
          user_id?: string | null
          utm_campaign?: string | null
        }
        Update: {
          asaas_customer_id?: string | null
          coupon_code?: string | null
          coupon_counted_at?: string | null
          created_at?: string
          customer_document?: string | null
          customer_email?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivered_at?: string | null
          discount_cents?: number
          id?: string
          installment_count?: number
          is_new_account?: boolean
          label_generated_count?: number
          label_pdf_url?: string | null
          label_price_cents?: number | null
          label_url?: string | null
          melhor_envio_shipment_id?: string | null
          nps_feedback?: string | null
          nps_score?: number | null
          nps_survey_sent_at?: string | null
          nps_would_recommend?: boolean | null
          payment_id?: string | null
          payment_method?: string | null
          payment_provider?: string | null
          payment_status?: string | null
          pix_regenerated_at?: string | null
          pix_regenerated_count?: number
          invoice_url?: string | null
          posted_email_sent_at?: string | null
          prepared_email_sent_at?: string | null
          refused_email_sent_at?: string | null
          referrer_user_id?: string | null
          reminder_10min_sent_at?: string | null
          reminder_24h_sent_at?: string | null
          shipped_email_sent_at?: string | null
          shipping_address?: Json | null
          shipping_cost_cents?: number | null
          status?: Database["public"]["Enums"]["order_status"]
          stock_debited_at?: string | null
          subtotal_cents?: number
          total_cents?: number
          tracking_code?: string | null
          updated_at?: string
          user_id?: string | null
          utm_campaign?: string | null
        }
        Relationships: []
      }
      payment_health_status: {
        Row: {
          check_name: string
          checked_at: string
          detail: string | null
          last_alert_at: string | null
          ok: boolean
        }
        Insert: {
          check_name: string
          checked_at?: string
          detail?: string | null
          last_alert_at?: string | null
          ok: boolean
        }
        Update: {
          check_name?: string
          checked_at?: string
          detail?: string | null
          last_alert_at?: string | null
          ok?: boolean
        }
        Relationships: []
      }
      product_quantity_options: {
        Row: {
          active: boolean
          created_at: string
          id: string
          product_id: string
          units: number
        }
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          product_id: string
          units: number
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          product_id?: string
          units?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_quantity_options_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_images: {
        Row: {
          alt_text: string
          created_at: string
          id: string
          position: number
          product_id: string
          storage_path: string
        }
        Insert: {
          alt_text: string
          created_at?: string
          id?: string
          position?: number
          product_id: string
          storage_path: string
        }
        Update: {
          alt_text?: string
          created_at?: string
          id?: string
          position?: number
          product_id?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_reviews: {
        Row: {
          approved: boolean
          author_name: string
          comment: string | null
          created_at: string
          id: string
          order_id: string | null
          product_id: string
          rating: number
        }
        Insert: {
          approved?: boolean
          author_name: string
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          product_id: string
          rating: number
        }
        Update: {
          approved?: boolean
          author_name?: string
          comment?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          product_id?: string
          rating?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_slug_redirects: {
        Row: {
          created_at: string
          old_slug: string
          product_id: string
        }
        Insert: {
          created_at?: string
          old_slug: string
          product_id: string
        }
        Update: {
          created_at?: string
          old_slug?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_slug_redirects_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          kit_of_variant_id: string | null
          kit_units: number | null
          kit_freight_cents: number | null
          kit_freight_checked_at: string | null
          kit_state_uf: string | null
          kit_discount_pct: number
          kit_margin_pct: number
          kit_tax_pct: number | null
          kit_card_cents: number
          card_fee_fixed_cents: number
          card_fee_pct: number
          compare_at_price_cents: number | null
          cost_cents: number | null
          cost_synced_at: string | null
          coupon_avg_pct: number
          cover_image_path: string | null
          created_at: string
          discount_pct: number
          extra_cost_cents: number | null
          freight_cost_cents: number | null
          gtin_ean: string | null
          id: string
          low_stock_alerted_at: string | null
          margem_promo_pct: number
          margin_pct: number
          name: string
          package_height_cm: number | null
          package_length_cm: number | null
          package_weight_kg: number | null
          package_width_cm: number | null
          parent_variant_id: string | null
          price_cents: number
          product_id: string
          shipping_cost_pct: number
          sku: string | null
          stock_quantity: number
          tax_rate_pct: number
          updated_at: string
        }
        Insert: {
          kit_of_variant_id?: string | null
          kit_freight_cents?: number | null
          kit_freight_checked_at?: string | null
          kit_state_uf?: string | null
          kit_discount_pct?: number
          kit_margin_pct?: number
          kit_tax_pct?: number | null
          kit_card_cents?: number
          kit_units?: number | null
          card_fee_fixed_cents?: number
          card_fee_pct?: number
          compare_at_price_cents?: number | null
          cost_cents?: number | null
          cost_synced_at?: string | null
          coupon_avg_pct?: number
          cover_image_path?: string | null
          created_at?: string
          discount_pct?: number
          extra_cost_cents?: number | null
          freight_cost_cents?: number | null
          gtin_ean?: string | null
          id?: string
          low_stock_alerted_at?: string | null
          margem_promo_pct?: number
          margin_pct?: number
          name: string
          package_height_cm?: number | null
          package_length_cm?: number | null
          package_weight_kg?: number | null
          package_width_cm?: number | null
          parent_variant_id?: string | null
          price_cents: number
          product_id: string
          shipping_cost_pct?: number
          sku?: string | null
          stock_quantity?: number
          tax_rate_pct?: number
          updated_at?: string
        }
        Update: {
          kit_of_variant_id?: string | null
          kit_freight_cents?: number | null
          kit_freight_checked_at?: string | null
          kit_state_uf?: string | null
          kit_discount_pct?: number
          kit_margin_pct?: number
          kit_tax_pct?: number | null
          kit_card_cents?: number
          kit_units?: number | null
          card_fee_fixed_cents?: number
          card_fee_pct?: number
          compare_at_price_cents?: number | null
          cost_cents?: number | null
          cost_synced_at?: string | null
          coupon_avg_pct?: number
          cover_image_path?: string | null
          created_at?: string
          discount_pct?: number
          extra_cost_cents?: number | null
          freight_cost_cents?: number | null
          gtin_ean?: string | null
          id?: string
          low_stock_alerted_at?: string | null
          margem_promo_pct?: number
          margin_pct?: number
          name?: string
          package_height_cm?: number | null
          package_length_cm?: number | null
          package_weight_kg?: number | null
          package_width_cm?: number | null
          parent_variant_id?: string | null
          price_cents?: number
          product_id?: string
          shipping_cost_pct?: number
          sku?: string | null
          stock_quantity?: number
          tax_rate_pct?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_parent_variant_id_fkey"
            columns: ["parent_variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          quantity_options_enabled: boolean
          category_id: string | null
          cest: string | null
          cfop_exportacao: string | null
          cfop_venda_mesmo_estado: string | null
          cfop_venda_outros_estados: string | null
          created_at: string
          csosn: string | null
          description: string | null
          focus_keyword: string | null
          id: string
          ncm: string | null
          origem: string | null
          seo_description: string | null
          seo_keywords: string[]
          seo_title: string | null
          slug: string
          status: Database["public"]["Enums"]["product_status"]
          title: string
          updated_at: string
          video_poster_url: string | null
          video_url: string | null
        }
        Insert: {
          quantity_options_enabled?: boolean
          category_id?: string | null
          cest?: string | null
          cfop_exportacao?: string | null
          cfop_venda_mesmo_estado?: string | null
          cfop_venda_outros_estados?: string | null
          created_at?: string
          csosn?: string | null
          description?: string | null
          focus_keyword?: string | null
          id?: string
          ncm?: string | null
          origem?: string | null
          seo_description?: string | null
          seo_keywords?: string[]
          seo_title?: string | null
          slug: string
          status?: Database["public"]["Enums"]["product_status"]
          title: string
          updated_at?: string
          video_poster_url?: string | null
          video_url?: string | null
        }
        Update: {
          quantity_options_enabled?: boolean
          category_id?: string | null
          cest?: string | null
          cfop_exportacao?: string | null
          cfop_venda_mesmo_estado?: string | null
          cfop_venda_outros_estados?: string | null
          created_at?: string
          csosn?: string | null
          description?: string | null
          focus_keyword?: string | null
          id?: string
          ncm?: string | null
          origem?: string | null
          seo_description?: string | null
          seo_keywords?: string[]
          seo_title?: string | null
          slug?: string
          status?: Database["public"]["Enums"]["product_status"]
          title?: string
          updated_at?: string
          video_poster_url?: string | null
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      referral_codes: {
        Row: {
          code: string
          created_at: string
          user_id: string
        }
        Insert: {
          code: string
          created_at?: string
          user_id: string
        }
        Update: {
          code?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      restock_notifications: {
        Row: {
          created_at: string
          email: string
          id: string
          name: string | null
          notified_at: string | null
          product_variant_id: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          name?: string | null
          notified_at?: string | null
          product_variant_id: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          name?: string | null
          notified_at?: string | null
          product_variant_id?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "restock_notifications_product_variant_id_fkey"
            columns: ["product_variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          address_city: string | null
          address_street: string | null
          address_neighborhood: string | null
          address_zip: string | null
          address_state: string | null
          admin_notification_email: string | null
          business_hours: string | null
          cnpj: string | null
          email: string | null
          facebook_url: string | null
          free_shipping_threshold_cents: number
          ga4_measurement_id: string | null
          ga4_property_id: string | null
          id: string
          instagram_handle: string | null
          marketing_last_campaign_at: string | null
          checkout_mode: string
          meta_pixel_id: string | null
          phone: string | null
          razao_social: string | null
          referral_reward_percent: number
          shipping_carrier_preference: string | null
          shipping_origin_city: string | null
          shipping_origin_neighborhood: string | null
          shipping_origin_number: string | null
          shipping_origin_state: string | null
          shipping_origin_street: string | null
          shipping_origin_zip: string | null
          shipping_alert_range_pct: number
          store_name: string
          updated_at: string
          welcome_coupon_percent: number | null
          whatsapp: string | null
        }
        Insert: {
          address_city?: string | null
          address_street?: string | null
          address_neighborhood?: string | null
          address_zip?: string | null
          address_state?: string | null
          admin_notification_email?: string | null
          business_hours?: string | null
          cnpj?: string | null
          email?: string | null
          facebook_url?: string | null
          free_shipping_threshold_cents?: number
          ga4_measurement_id?: string | null
          ga4_property_id?: string | null
          id?: string
          instagram_handle?: string | null
          marketing_last_campaign_at?: string | null
          checkout_mode?: string
          meta_pixel_id?: string | null
          phone?: string | null
          razao_social?: string | null
          referral_reward_percent?: number
          shipping_carrier_preference?: string | null
          shipping_origin_city?: string | null
          shipping_origin_neighborhood?: string | null
          shipping_origin_number?: string | null
          shipping_origin_state?: string | null
          shipping_origin_street?: string | null
          shipping_origin_zip?: string | null
          shipping_alert_range_pct?: number
          store_name?: string
          updated_at?: string
          welcome_coupon_percent?: number | null
          whatsapp?: string | null
        }
        Update: {
          address_city?: string | null
          address_street?: string | null
          address_neighborhood?: string | null
          address_zip?: string | null
          address_state?: string | null
          admin_notification_email?: string | null
          business_hours?: string | null
          cnpj?: string | null
          email?: string | null
          facebook_url?: string | null
          free_shipping_threshold_cents?: number
          ga4_measurement_id?: string | null
          ga4_property_id?: string | null
          id?: string
          instagram_handle?: string | null
          marketing_last_campaign_at?: string | null
          checkout_mode?: string
          meta_pixel_id?: string | null
          phone?: string | null
          razao_social?: string | null
          referral_reward_percent?: number
          shipping_carrier_preference?: string | null
          shipping_origin_city?: string | null
          shipping_origin_neighborhood?: string | null
          shipping_origin_number?: string | null
          shipping_origin_state?: string | null
          shipping_origin_street?: string | null
          shipping_origin_zip?: string | null
          shipping_alert_range_pct?: number
          store_name?: string
          updated_at?: string
          welcome_coupon_percent?: number | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      auditoria_resumo: { Args: never; Returns: Json }
      clear_integration_secret: {
        Args: { p_integration_id: string }
        Returns: undefined
      }
      create_data_request: {
        Args: {
          p_details: string
          p_email: string
          p_name: string
          p_phone: string
          p_request_type: string
        }
        Returns: string
      }
      get_customer_user_id: { Args: { p_email: string }; Returns: string }
      get_integration_secret: {
        Args: { p_integration_id: string }
        Returns: string
      }
      get_site_settings_admin: {
        Args: never
        Returns: {
          address_city: string | null
          address_street: string | null
          address_neighborhood: string | null
          address_zip: string | null
          address_state: string | null
          admin_notification_email: string | null
          business_hours: string | null
          cnpj: string | null
          email: string | null
          facebook_url: string | null
          free_shipping_threshold_cents: number
          ga4_measurement_id: string | null
          ga4_property_id: string | null
          id: string
          instagram_handle: string | null
          marketing_last_campaign_at: string | null
          checkout_mode: string
          meta_pixel_id: string | null
          phone: string | null
          razao_social: string | null
          referral_reward_percent: number
          shipping_carrier_preference: string | null
          shipping_origin_city: string | null
          shipping_origin_neighborhood: string | null
          shipping_origin_number: string | null
          shipping_origin_state: string | null
          shipping_origin_street: string | null
          shipping_origin_zip: string | null
          shipping_alert_range_pct: number
          store_name: string
          updated_at: string
          welcome_coupon_percent: number | null
          whatsapp: string | null
        }
        SetofOptions: {
          from: "*"
          to: "site_settings"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      relatorio_token_valido: { Args: { t: string }; Returns: boolean }
      relatorio_webhook_url: { Args: never; Returns: string }
      set_integration_secret: {
        Args: { p_integration_id: string; p_secret_value: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "customer"
      lead_source: "contact_form" | "newsletter" | "abandoned_cart"
      order_status:
        | "pending"
        | "paid"
        | "shipped"
        | "completed"
        | "cancelled"
        | "refunded"
      product_status: "draft" | "published"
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
      app_role: ["admin", "customer"],
      lead_source: ["contact_form", "newsletter", "abandoned_cart"],
      order_status: [
        "pending",
        "paid",
        "shipped",
        "completed",
        "cancelled",
        "refunded",
      ],
      product_status: ["draft", "published"],
    },
  },
} as const
