/* ZWEIERLEI Studio — DE / EN Internationalisierung für Drop-Screen & Shop */
(() => {
  "use strict";

  const LANG_KEY = "zweierlei_shop_lang_v1";

  const DICT = {
    de: {
      page_title: "ZWEIERLEI — Shop",
      skip_to_content: "Direkt zum Inhalt",
      announcement: "EINZELSTÜCKE · HANDMADE IN BAD NAUHEIM · ZWEIERLEI STUDIO",
      drop_fallback: "Pop-up-Shop geöffnet bis Sonntag, 27. Dezember, 23:59 Uhr",
      drop_meta: "Bis So, 27.12. · 23:59 Uhr · Versand Montags",
      drop_days_hours: "Pop-up-Shop noch {days} {day_unit} und {hours} {hour_unit} geöffnet",
      drop_days_only: "Pop-up-Shop noch {days} {day_unit} geöffnet",
      drop_hours_mins: "Pop-up-Shop noch {hours} {hour_unit} und {mins} {min_unit} geöffnet",
      drop_hours_only: "Pop-up-Shop noch {hours} {hour_unit} geöffnet",
      drop_mins_only: "Pop-up-Shop noch {mins} {min_unit} geöffnet",
      drop_closed_preview: "Pop-up-Shop geschlossen · Vorschau-Modus",
      unit_day_one: "Tag",
      unit_day_many: "Tage",
      unit_hour_one: "Stunde",
      unit_hour_many: "Stunden",
      unit_min_one: "Minute",
      unit_min_many: "Minuten",
      gate_announcement: "POP-UP-SHOP GESCHLOSSEN · NÄCHSTER DROP IN VORBEREITUNG · ZWEIERLEI STUDIO",
      gate_gallery_link: "Alle Stücke in der Galerie ansehen →",
      nav_studio_back: "← Studio",
      nav_studio: "Studio",
      nav_shop: "Shop",
      nav_instagram: "Instagram",
      nav_contact: "Kontakt",
      nav_withdrawal: "Widerruf",
      nav_imprint: "Impressum",
      nav_privacy: "Datenschutz",
      nav_legal: "Rechtliches",
      nav_more_about: "Mehr über uns ↗",
      theme_aria: "Darstellung umschalten",
      lang_aria: "Switch to English",
      loading_items: "Lade verfügbare Stücke …",

      // Drop Gate
      gate_quote_html: "POP-UP-SHOP IST<br>GESCHLOSSEN",
      gate_desc: "Danke für euren Zuspruch beim ersten Pop-up-Shop. Alle Bestellungen gehen am Montag auf die Reise – im Atelier in Bad Nauheim entstehen jetzt neue Einzelstücke für den nächsten Drop.",
      gate_lead: "Gebt mir Bescheid, wenn ihr öffnet.",
      gate_email_placeholder: "Deine E-Mail-Adresse",
      gate_email_aria: "Für den nächsten Drop eintragen",
      gate_email_invalid: "Bitte gib eine gültige E-Mail-Adresse ein.",
      gate_email_sending: "Wird eingetragen …",
      gate_email_pending: "Fast geschafft – schau kurz in dein Postfach und bestätige deine E-Mail-Adresse.",
      gate_email_error: "Hat gerade nicht geklappt – schreib uns gern kurz an hi@zweierlei.studio.",
      gate_confirmed_kicker: "Anmeldung bestätigt",
      gate_confirmed_title: "Du stehst auf der Liste.",
      gate_confirmed_text: "Wir melden uns bei dir, sobald wir unseren Shop für den nächsten Drop öffnen.",
      gate_code_toggle: "Zugangscode eingeben",
      gate_code_placeholder: "Zugangscode",
      gate_code_aria: "Shop öffnen",
      gate_code_empty: "Bitte Zugangscode eingeben.",
      gate_code_wrong: "Zugangscode stimmt nicht. Bitte erneut versuchen.",
      gate_code_https: "Bitte über HTTPS öffnen.",

      // Header & Drawers
      wishlist_title: "Merkliste",
      wishlist_open_aria: "Merkliste öffnen",
      wishlist_close_aria: "Merkliste schließen",
      wishlist_share_btn: "Meine Auswahl teilen",
      wishlist_add_all_btn: "Alle verfügbaren in den Warenkorb",
      wishlist_adding_all: "Verfügbare Stücke werden hinzugefügt …",
      wishlist_add_all_done_one: "1 Stück in den Warenkorb gelegt.",
      wishlist_add_all_done_many: "{n} Stücke in den Warenkorb gelegt.",
      wishlist_add_all_partial: "{ok} in den Warenkorb gelegt, {fail} nicht hinzugefügt.",
      wishlist_add_all_none: "Kein weiteres Stück konnte hinzugefügt werden.",
      wishlist_open_cart_btn: "Zum Warenkorb ({n})",
      wishlist_local_note: "Lokal auf diesem Gerät gespeichert – ganz ohne Konto.",
      wishlist_empty_title: "Deine Merkliste ist noch leer.",
      wishlist_empty_sub: "Tippe auf das kleine Herz an einem Paar, um es dir hier zu merken.",
      wishlist_item_avail: "Einzelstück · verfügbar",
      wishlist_item_sold: "Dieses Einzelstück ist vergeben",
      cart_label: "Warenkorb",
      cart_open_aria: "Warenkorb öffnen",
      cart_aria_empty: "Warenkorb, leer",
      cart_aria_one: "Warenkorb, 1 Artikel",
      cart_aria_many: "Warenkorb, {n} Artikel",
      cart_live_empty: "Warenkorb ist leer.",
      cart_live_one: "1 Artikel im Warenkorb.",
      cart_live_many: "{n} Artikel im Warenkorb.",
      cart_rec_title: "Passend dazu",
      cart_rec_sub: "Stecker aus derselben Farbwelt",
      cart_rec_add_aria: "Passenden Stecker für {price} in den Warenkorb",
      cart_close_aria: "Warenkorb schließen",
      cart_subtotal: "Zwischensumme",
      cart_note: "Kein USt.-Ausweis (§ 19 UStG) · Versand nur innerhalb Deutschlands (5,99 €, frei ab 99 €) · Versand immer montags.",
      cart_free_ship_rem: "Noch {amount} bis zum kostenlosen Versand (ab 99 €)",
      cart_free_ship_ok: "Kostenloser Versand freigeschaltet ✓",
      shop_h1: "Handgefertigte Ohrringe aus Polymer Clay",
      nav_categories: "Kategorien",
      cart_checkout: "Zur Kasse",
      cart_empty: "Dein Warenkorb ist noch leer.",
      cart_browse: "Stücke ansehen",
      cart_item_title: "Ohrringe",
      cart_item_qty: "{n}× Einzelstück",
      cart_remove: "Entfernen",
      cart_removing: "Artikel wird entfernt …",
      cart_remove_error: "Entfernen fehlgeschlagen. Bitte prüfe den Warenkorb und versuche es erneut.",
      cart_gift_note: "Digitaler Gutschein per E-Mail · Keine Versandkosten.",
      cart_wait: "Bitte kurz warten …",
      cart_already_in: "Dieses Einzelstück liegt bereits in deinem Warenkorb.",
      cart_add_err: "Artikel konnte nicht hinzugefügt werden.",
      cart_check_err: "Bitte prüfe deinen Warenkorb.",
      cart_added: "In den Warenkorb gelegt.",
      cart_update_err: "Warenkorb konnte nicht aktualisiert werden.",
      cart_conn_err: "Verbindung zu Shopify fehlgeschlagen.",
      cart_busy: "Warenkorb beschäftigt. Bitte gleich erneut versuchen.",
      cart_adding: "Wird hinzugefügt …",
      cart_oos: "Dieses Paar ist gerade nicht mehr verfügbar.",
      cart_unconfirmed: "Hinzufügen nicht bestätigt. Bitte prüfe deinen Warenkorb.",
      cart_unexpected_url: "Unerwartete Checkout-Adresse.",
      cart_redirecting: "Weiter zum sicheren Shopify-Checkout …",

      // Gallery & Filters
      filter_form_label: "Form",
      filter_color_aria: "Farbwelt",
      filter_reset: "Auswahl löschen",
      sort_label: "Sortierung",
      sort_recommended: "Empfohlen",
      sort_newest: "Neueste",
      sort_price_asc: "Preis ↑",
      sort_price_desc: "Preis ↓",
      count_one: "Stück",
      count_many: "Stücke",
      gallery_empty: "Aktuell sind in dieser Auswahl keine Stücke verfügbar.",
      gallery_showing: "{shown} von {total} Stücken angezeigt",
      gallery_load_more: "Weitere Stücke anzeigen (+{next})",
      color_alle: "Alle Farbwelten",
      color_schwarz: "Schwarz & Anthrazit",
      color_weiss: "Weiß & Creme",
      color_kobalt: "Blau",
      color_gruen: "Grün & Petrol",
      color_beere: "Rot & Beere",
      color_rose: "Rosé & Flieder",
      color_sonne: "Gold, Senf & Braun",
      form_alle: "Alle",
      form_creolen: "Creolen",
      form_stecker: "Stecker",
      form_haenger: "Hänger",

      // Product Card & PDP
      btn_add_to_cart: "In den Warenkorb",
      btn_in_cart: "Im Warenkorb",
      btn_in_cart_check: "Im Warenkorb ✓",
      pill_sold: "Vergeben",
      btn_wish: "Merken",
      btn_wished: "Gemerkt",
      btn_wish_aria: "Auf die Merkliste",
      btn_share: "Teilen",
      btn_share_aria: "Dieses Stück teilen",
      back_label: "Zurück",
      back_aria: "Zurück zur Übersicht",
      all_pieces_label: "Alle Stücke",
      pdp_tax_note: "zzgl. Versand · kein USt.-Ausweis (§ 19 UStG)",
      pdp_tax_shipping_link: "zzgl. Versand",
      pdp_tax_vat_note: "kein USt.-Ausweis (§ 19 UStG)",
      pdp_status_avail: "Einzelstück · 1 Paar verfügbar",
      pdp_status_sold: "Dieses Einzelstück ist vergeben",
      pdp_size_label: "Maße",
      pdp_size_note: "(H × B)",
      pdp_zoom_aria: "Foto vergrößern",
      pdp_shipping_title: "Versand",
      pdp_shipping_body: "Versand ausschließlich innerhalb Deutschlands: 5,99 € (ab 99,00 € versandkostenfrei). Wir versenden immer montags (bei Feiertagen am nächsten Werktag).",
      pdp_withdrawal_body: "Es gilt ausschließlich das gesetzliche Widerrufsrecht (14 Tage, kein freiwilliges Rückgaberecht). Die unmittelbaren Kosten der Rücksendung trägt der Käufer.",
      pdp_withdrawal_link: "Widerrufsbelehrung & Musterformular ↗",
      pdp_care_title: "Pflegehinweise",
      pdp_care_1: "Vor Wasser, Parfüm, Kosmetika und starker Hitze schützen.",
      pdp_care_2: "Beim Duschen, Schwimmen und Sport ablegen.",
      pdp_care_3: "Zur Reinigung genügt ein weiches, leicht feuchtes Tuch.",
      pdp_related_title: "Weitere Stücke",
      wear_img_alt: "Tragebeispiel (KI-generiert, nicht maßstabsgetreu)",
      pdp_ai_wear_note: "Tragebeispiel (KI-generiert, nicht maßstabsgetreu)",
      lightbox_title: "Detailansicht",
      lightbox_close: "Schließen",
      lightbox_zoom_in: "Vergrößern",
      lightbox_zoom_out: "Verkleinern",

      // Share Sheet & Wish Composer
      share_piece_title: "Dieses Stück teilen",
      share_piece_sub: "Manche Dinge sind zu schön, um sie für sich zu behalten.",
      share_wa_title: "WhatsApp",
      share_wa_piece_desc: "Direkt mit Produktvorschau verschicken",
      share_pin_desc: "Auf einer Pinnwand merken",
      share_copy_title: "Link kopieren",
      share_copy_piece_desc: "Direkten Link zu diesem Einzelstück kopieren",
      share_wish_title: "Als Wunsch verschicken",
      share_wish_desc: "Mit persönlichem Nachrichtenvorschlag",
      share_more_title: "Weitere Optionen",
      share_more_desc: "Teilen-Menü deines Smartphones öffnen",
      share_copied: "Link kopiert ✓",
      share_copy_fail: "Link konnte nicht kopiert werden.",
      share_wa_piece_msg: "Schau mal, dieses handgefertigte Einzelstück von ZWEIERLEI ({price}):\n{url}",
      share_native_piece_title: "ZWEIERLEI — Handgefertigtes Einzelstück · {price}",
      share_native_piece_text: "Handgefertigtes Einzelstück von ZWEIERLEI ({price})",
      wish_composer_sub: "Du kannst den Text vor dem Abschicken ganz nach Lust und Laune anpassen.",
      wish_piece_default: "Falls du noch eine kleine Geschenkidee für mich suchst … 🤍\n\nZWEIERLEI · Handgefertigtes Einzelstück · {price}\n{url}",
      wish_piece_meta_title: "ZWEIERLEI · Einzelstück",
      wish_send_wa: "Per WhatsApp senden",
      wish_copy_msg: "Nachricht kopieren",
      wish_msg_copied: "Nachricht kopiert ✓",
      wish_msg_copy_fail: "Konnte nicht kopiert werden.",
      wish_msg_label: "Persönliche Nachricht",

      share_list_title: "Meine Auswahl teilen",
      share_list_sub: "{count} aus deiner Merkliste — als Empfehlung oder Wunschliste.",
      share_wa_list_desc: "Auswahl direkt über WhatsApp schicken",
      share_copy_list_desc: "Persönlichen Auswahl-Link kopieren",
      share_wish_list_title: "Als Wunschliste verschicken",
      share_wa_list_msg: "Meine ZWEIERLEI-Auswahl ({count}):\n{url}",
      share_native_list_title: "ZWEIERLEI — Meine Auswahl ({count})",
      share_native_list_text: "Meine persönliche ZWEIERLEI-Auswahl ({count})",
      wish_list_default: "Falls du noch eine kleine Geschenkidee für mich suchst – hier ist meine kleine ZWEIERLEI-Auswahl … 🤍\n\n{count} ansehen:\n{url}",
      wish_list_meta_title: "ZWEIERLEI · Meine Auswahl",

      // Shared Selection View
      sel_eyebrow: "ZWEIERLEI · Persönliche Merkliste",
      sel_title: "Geteilte Auswahl",
      sel_one: "handgefertigtes Einzelstück",
      sel_many: "handgefertigte Einzelstücke",
      sel_empty: "Diese Auswahl enthält aktuell keine verfügbaren Stücke mehr.",
      sel_browse_all: "Alle Stücke ansehen",

      // Studio Values & Footer
      val_1_title: "Einzelstücke",
      val_1_text: "Wir fertigen fast ausschließlich Unikate.",
      val_2_title: "Handgefertigt",
      val_2_text: "Mit Ruhe und Sorgfalt im eigenen Studio in Bad Nauheim gefertigt.",
      val_3_title: "Federleicht",
      val_3_text: "Aus Polymer Ton, Edelstahl und vergoldeten Details entstehen Stücke mit ganz eigenem Charakter. Dank des Materials bleiben selbst große Designs federleicht und angenehm zu tragen.",
      footer_bio: "Seit über 20 Jahren eng verbunden, fertigen wir seit 2025 in unserem Studio in Bad Nauheim federleichte Ohrringe aus Polymer Clay, Edelstahl und Messing – fast ausschließlich als Unikate.",
      footer_bottom_right: "§ 19 UStG ohne Umsatzsteuer · Versand nur DE (immer montags, 5,99 € · frei ab 99 €)",
      policy_shipping: "Versand ↗",
      policy_refund: "Widerruf ↗",
      policy_terms: "AGB ↗",
      policy_imprint: "Impressum ↗",
      policy_privacy: "Datenschutz ↗",
      load_error: "Shop konnte nicht geladen werden.",
      retry_btn: "Erneut versuchen",
    },

    en: {
      page_title: "ZWEIERLEI — Shop",
      skip_to_content: "Skip to content",
      announcement: "ONE-OF-A-KIND PIECES · HANDMADE IN BAD NAUHEIM · ZWEIERLEI STUDIO",
      drop_fallback: "Pop-up shop open until Sunday, 27 December, 23:59 CET",
      drop_meta: "Until Sun, 27 Dec · 23:59 CET · Ships Mondays",
      drop_days_hours: "Pop-up shop open for {days} {day_unit} and {hours} {hour_unit}",
      drop_days_only: "Pop-up shop open for {days} {day_unit}",
      drop_hours_mins: "Pop-up shop open for {hours} {hour_unit} and {mins} {min_unit}",
      drop_hours_only: "Pop-up shop open for {hours} {hour_unit}",
      drop_mins_only: "Pop-up shop open for {mins} {min_unit}",
      drop_closed_preview: "Pop-up shop closed · Preview mode",
      unit_day_one: "day",
      unit_day_many: "days",
      unit_hour_one: "hour",
      unit_hour_many: "hours",
      unit_min_one: "minute",
      unit_min_many: "minutes",
      gate_announcement: "POP-UP SHOP CLOSED · NEXT DROP IN PREPARATION · ZWEIERLEI STUDIO",
      gate_gallery_link: "Browse all pieces in the gallery →",
      nav_studio_back: "← Studio",
      nav_studio: "Studio",
      nav_shop: "Shop",
      nav_instagram: "Instagram",
      nav_contact: "Contact",
      nav_withdrawal: "Withdrawal",
      nav_imprint: "Imprint",
      nav_privacy: "Privacy",
      nav_legal: "Legal",
      nav_more_about: "More about us ↗",
      theme_aria: "Toggle light/dark mode",
      lang_aria: "Auf Deutsch wechseln",
      loading_items: "Loading available pieces …",

      // Drop Gate
      gate_quote_html: "POP-UP SHOP IS<br>CLOSED",
      gate_desc: "Thank you for visiting our first pop-up shop. All orders ship on Monday – in our Bad Nauheim studio we are now crafting new one-of-a-kind pieces for the next drop.",
      gate_lead: "Let me know when you open.",
      gate_email_placeholder: "Your email address",
      gate_email_aria: "Sign up for the next drop",
      gate_email_invalid: "Please enter a valid email address.",
      gate_email_sending: "Signing up …",
      gate_email_pending: "Almost there – please check your inbox and confirm your email address.",
      gate_email_error: "Something went wrong – feel free to email us at hi@zweierlei.studio.",
      gate_confirmed_kicker: "Subscription confirmed",
      gate_confirmed_title: "You're on the list.",
      gate_confirmed_text: "We'll let you know as soon as our shop reopens for the next drop.",
      gate_code_toggle: "Enter access code",
      gate_code_placeholder: "Access code",
      gate_code_aria: "Open shop",
      gate_code_empty: "Please enter an access code.",
      gate_code_wrong: "Incorrect access code. Please try again.",
      gate_code_https: "Please open via HTTPS.",

      // Header & Drawers
      wishlist_title: "Wishlist",
      wishlist_open_aria: "Open wishlist",
      wishlist_close_aria: "Close wishlist",
      wishlist_share_btn: "Share my selection",
      wishlist_add_all_btn: "Add all available to bag",
      wishlist_adding_all: "Adding available pieces …",
      wishlist_add_all_done_one: "1 piece added to bag.",
      wishlist_add_all_done_many: "{n} pieces added to bag.",
      wishlist_add_all_partial: "{ok} added to bag, {fail} could not be added.",
      wishlist_add_all_none: "No additional pieces could be added.",
      wishlist_open_cart_btn: "Open bag ({n})",
      wishlist_local_note: "Saved locally on this device – no account needed.",
      wishlist_empty_title: "Your wishlist is still empty.",
      wishlist_empty_sub: "Tap the little heart on any pair to save it here.",
      wishlist_item_avail: "One of a kind · available",
      wishlist_item_sold: "This one-of-a-kind piece is sold",
      cart_label: "Bag",
      cart_open_aria: "Open bag",
      cart_aria_empty: "Bag, empty",
      cart_aria_one: "Bag, 1 item",
      cart_aria_many: "Bag, {n} items",
      cart_live_empty: "Bag is empty.",
      cart_live_one: "1 item in bag.",
      cart_live_many: "{n} items in bag.",
      cart_rec_title: "Pair with",
      cart_rec_sub: "Studs in the same colour world",
      cart_rec_add_aria: "Add matching stud for {price} to bag",
      cart_close_aria: "Close bag",
      cart_subtotal: "Subtotal",
      cart_note: "No VAT shown (§ 19 UStG) · Shipping within Germany only (€5.99, free from €99) · Ships every Monday.",
      cart_free_ship_rem: "{amount} away from free shipping in Germany (from €99)",
      cart_free_ship_ok: "Free shipping in Germany unlocked ✓",
      shop_h1: "Handmade Polymer Clay Earrings",
      nav_categories: "Categories",
      cart_checkout: "Checkout",
      cart_empty: "Your bag is currently empty.",
      cart_browse: "Browse pieces",
      cart_item_title: "Earrings",
      cart_item_qty: "{n}× One-of-a-kind pair",
      cart_remove: "Remove",
      cart_removing: "Removing item …",
      cart_remove_error: "Could not remove the item. Please check your cart and try again.",
      cart_gift_note: "Digital gift card by email · No shipping costs.",
      cart_wait: "Please wait a moment …",
      cart_already_in: "This one-of-a-kind pair is already in your bag.",
      cart_add_err: "Could not add item to bag.",
      cart_check_err: "Please check your bag.",
      cart_added: "Added to bag.",
      cart_update_err: "Could not update bag.",
      cart_conn_err: "Connection to Shopify failed.",
      cart_busy: "Bag is busy. Please try again in a moment.",
      cart_adding: "Adding …",
      cart_oos: "This pair is no longer available.",
      cart_unconfirmed: "Could not confirm addition. Please check your bag.",
      cart_unexpected_url: "Unexpected checkout URL.",
      cart_redirecting: "Redirecting to secure Shopify checkout …",

      // Gallery & Filters
      filter_form_label: "Shape",
      filter_color_aria: "Color palette",
      filter_reset: "Clear filters",
      sort_label: "Sort",
      sort_recommended: "Featured",
      sort_newest: "Newest",
      sort_price_asc: "Price ↑",
      sort_price_desc: "Price ↓",
      count_one: "piece",
      count_many: "pieces",
      gallery_empty: "No pieces are currently available for this selection.",
      gallery_showing: "Showing {shown} of {total} pieces",
      gallery_load_more: "Show more pieces (+{next})",
      color_alle: "All colors",
      color_schwarz: "Black & Charcoal",
      color_weiss: "White & Cream",
      color_kobalt: "Blue",
      color_gruen: "Green & Petrol",
      color_beere: "Red & Berry",
      color_rose: "Rosé & Lilac",
      color_sonne: "Gold, Mustard & Brown",
      form_alle: "All",
      form_creolen: "Hoops",
      form_stecker: "Studs",
      form_haenger: "Drops",

      // Product Card & PDP
      btn_add_to_cart: "Add to bag",
      btn_in_cart: "In bag",
      btn_in_cart_check: "In bag ✓",
      pill_sold: "Sold",
      btn_wish: "Save",
      btn_wished: "Saved",
      btn_wish_aria: "Save to wishlist",
      btn_share: "Share",
      btn_share_aria: "Share this piece",
      back_label: "Back",
      back_aria: "Back to overview",
      all_pieces_label: "All pieces",
      pdp_tax_note: "excl. shipping · no VAT shown (§ 19 UStG)",
      pdp_tax_shipping_link: "excl. shipping",
      pdp_tax_vat_note: "no VAT shown (§ 19 UStG)",
      pdp_status_avail: "One of a kind · 1 pair available",
      pdp_status_sold: "This one-of-a-kind piece is sold",
      pdp_size_label: "Dimensions",
      pdp_size_note: "(H × W)",
      pdp_zoom_aria: "Zoom photo",
      pdp_shipping_title: "Shipping",
      pdp_shipping_body: "Shipping within Germany only: €5.99 (free from €99.00). We ship every Monday (or the next business day on public holidays).",
      pdp_withdrawal_body: "Only the German statutory right of withdrawal applies (14 days, no voluntary returns). Return shipping costs are borne by the buyer.",
      pdp_withdrawal_link: "Withdrawal policy & form ↗",
      pdp_care_title: "Care instructions",
      pdp_care_1: "Protect from water, perfume, cosmetics, and intense heat.",
      pdp_care_2: "Remove before showering, swimming, or exercising.",
      pdp_care_3: "Clean gently with a soft, slightly damp cloth.",
      pdp_related_title: "More pieces",
      wear_img_alt: "Styling example (AI-generated, not to scale)",
      pdp_ai_wear_note: "Styling example (AI-generated, not to scale)",
      lightbox_title: "Detail view",
      lightbox_close: "Close",
      lightbox_zoom_in: "Zoom in",
      lightbox_zoom_out: "Zoom out",

      // Share Sheet & Wish Composer
      share_piece_title: "Share this piece",
      share_piece_sub: "Some things are too lovely to keep to yourself.",
      share_wa_title: "WhatsApp",
      share_wa_piece_desc: "Send directly with product preview",
      share_pin_desc: "Save to a Pinterest board",
      share_copy_title: "Copy link",
      share_copy_piece_desc: "Copy direct link to this one-of-a-kind piece",
      share_wish_title: "Send as a wish",
      share_wish_desc: "With an editable gift-hint message",
      share_more_title: "More options",
      share_more_desc: "Open your phone's share menu",
      share_copied: "Link copied ✓",
      share_copy_fail: "Could not copy link.",
      share_wa_piece_msg: "Look at this handmade one-of-a-kind pair by ZWEIERLEI ({price}):\n{url}",
      share_native_piece_title: "ZWEIERLEI — Handmade One-of-a-Kind Piece · {price}",
      share_native_piece_text: "Handmade one-of-a-kind earrings by ZWEIERLEI ({price})",
      wish_composer_sub: "Feel free to edit the message before sending.",
      wish_piece_default: "In case you're still looking for a little gift idea for me … 🤍\n\nZWEIERLEI · Handmade one-of-a-kind piece · {price}\n{url}",
      wish_piece_meta_title: "ZWEIERLEI · One of a kind",
      wish_send_wa: "Send via WhatsApp",
      wish_copy_msg: "Copy message",
      wish_msg_copied: "Message copied ✓",
      wish_msg_copy_fail: "Could not copy message.",
      wish_msg_label: "Personal message",

      share_list_title: "Share my selection",
      share_list_sub: "{count} from your wishlist — as a tip or gift wishlist.",
      share_wa_list_desc: "Send selection directly via WhatsApp",
      share_copy_list_desc: "Copy personal selection link",
      share_wish_list_title: "Send as a wishlist",
      share_wa_list_msg: "My ZWEIERLEI selection ({count}):\n{url}",
      share_native_list_title: "ZWEIERLEI — My Selection ({count})",
      share_native_list_text: "My personal ZWEIERLEI selection ({count})",
      wish_list_default: "In case you're looking for a little gift idea for me — here's my small ZWEIERLEI wishlist … 🤍\n\nView {count}:\n{url}",
      wish_list_meta_title: "ZWEIERLEI · My Selection",

      // Shared Selection View
      sel_eyebrow: "ZWEIERLEI · Personal Wishlist",
      sel_title: "Shared Selection",
      sel_one: "handmade one-of-a-kind piece",
      sel_many: "handmade one-of-a-kind pieces",
      sel_empty: "This selection currently has no available pieces left.",
      sel_browse_all: "View all pieces",

      // Studio Values & Footer
      val_1_title: "One of a kind",
      val_1_text: "We handcraft almost exclusively unique single pairs.",
      val_2_title: "Handmade",
      val_2_text: "Crafted with calm and care in our own studio in Bad Nauheim, Germany.",
      val_3_title: "Featherlight",
      val_3_text: "Made from polymer clay, stainless steel, and gold-plated details with a character all their own. Thanks to the material, even bold designs stay featherlight and comfortable to wear.",
      footer_bio: "Closely connected for over 20 years, we have been crafting featherlight polymer clay, stainless steel, and brass earrings in our Bad Nauheim studio since 2025 — almost exclusively one of a kind.",
      footer_bottom_right: "No VAT shown (§ 19 UStG) · Germany-only shipping (every Monday, €5.99 · free from €99)",
      policy_shipping: "Shipping ↗",
      policy_refund: "Returns ↗",
      policy_terms: "Terms ↗",
      policy_imprint: "Imprint ↗",
      policy_privacy: "Privacy ↗",
      load_error: "Could not load shop.",
      retry_btn: "Try again",
    },
  };

  function resolveInitialLang() {
    const p = new URLSearchParams(location.search).get("lang");
    if (p === "en" || p === "de") return p;
    let saved = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch {}
    return saved === "en" || saved === "de" ? saved : "de";
  }

  let currentLang = resolveInitialLang();

  function t(key, vars) {
    const dict = DICT[currentLang] || DICT.de;
    let s = key in dict ? dict[key] : (DICT.de[key] ?? key);
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        s = s.replaceAll(`{${k}}`, String(v));
      }
    }
    return s;
  }

  function syncStudioLinks(lang) {
    document.querySelectorAll("a[href]").forEach((a) => {
      const raw = (a.getAttribute("href") || "").trim();
      if (!/^https?:\/\/(www\.)?zweierlei\.studio(\/|$|\?)/i.test(raw)) return;
      try {
        const u = new URL(raw);
        if (lang === "en") u.searchParams.set("lang", "en");
        else u.searchParams.delete("lang");
        a.setAttribute("href", u.toString());
      } catch {}
    });
  }

  function applyDom(lang) {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute("data-lang", lang);
    document.title = t("page_title");

    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (key) el.textContent = t(key);
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.getAttribute("data-i18n-html");
      if (key) el.innerHTML = t(key);
    });
    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
      const key = el.getAttribute("data-i18n-placeholder");
      if (key) el.setAttribute("placeholder", t(key));
    });
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.getAttribute("data-i18n-aria");
      if (key) el.setAttribute("aria-label", t(key));
    });
    document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
      btn.textContent = lang === "de" ? "EN" : "DE";
      btn.setAttribute("aria-label", t("lang_aria"));
      btn.setAttribute("title", t("lang_aria"));
    });
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-label", t("theme_aria"));
    });

    syncStudioLinks(lang);
  }

  function setLang(l, fromUser = false) {
    currentLang = l === "en" ? "en" : "de";
    try { localStorage.setItem(LANG_KEY, currentLang); } catch {}
    applyDom(currentLang);
    window.dispatchEvent(new CustomEvent("zweierlei:langchange", { detail: { lang: currentLang } }));
    if (fromUser) {
      if (window.ZWE_ANALYTICS && typeof window.ZWE_ANALYTICS.trackEvent === "function") {
        window.ZWE_ANALYTICS.trackEvent("sprache-umgeschaltet", { sprache: currentLang, seite: "/shop" });
      } else if (window.umami && typeof window.umami.track === "function") {
        try { window.umami.track("sprache-umgeschaltet", { sprache: currentLang, seite: "/shop" }); } catch {}
      }
    }
  }

  window.ZWE_I18N = {
    getLang: () => currentLang,
    setLang,
    t,
    syncStudioLinks: () => syncStudioLinks(currentLang),
  };

  applyDom(currentLang);

  document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setLang(currentLang === "en" ? "de" : "en", true);
    });
  });
})();
