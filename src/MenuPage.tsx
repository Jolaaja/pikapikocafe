import { useEffect, useState } from "react";
import menuData from "../menu-data.json";
import cafeEspressoBar from "../assets/cafe-espresso-bar.webp";
import pikaPikoLogo from "../assets/pika-piko-logo.webp";
import { cafeInfo } from "./cafe-info";
import { readLanguagePreference, saveLanguagePreference } from "./language-preference";

type Language = "id" | "en";
type Temperature = "cold" | "hot";
type MenuItem = {
  name: string;
  price: number;
  image?: string;
  temperatures?: Temperature[];
  note?: Record<Language, string>;
};
type MenuNote = Record<Language, string>;
type MenuCategory = {
  id: string;
  title: Record<Language, string>;
  description: Record<Language, string>;
  images?: string[];
  notes?: MenuNote[];
  items: MenuItem[];
};

const categoryOrder = ["coffee", "tea", "mocktail", "milky", "herbal", "main-course", "bowls", "light-meal", "snacks"];
const paperColumns = [
  ["coffee", "tea"],
  ["bowls", "mocktail", "light-meal", "main-course"],
  ["snacks", "milky", "herbal"]
];
const posterCategoryNumbers: Record<string, number> = {
  "main-course": 1,
  bowls: 2,
  snacks: 3,
  "light-meal": 4,
  coffee: 5,
  tea: 6,
  mocktail: 7,
  milky: 8,
  herbal: 9
};
const categories = [...menuData.categories as MenuCategory[]].sort((first, second) =>
  categoryOrder.indexOf(first.id) - categoryOrder.indexOf(second.id)
);

const copy = {
  id: {
    title: "Our Menu",
    description: "Lihat menu kopi, makanan, mocktail, teh, dan minuman herbal Pika Piko Cafe di Cileunyi, Kabupaten Bandung.",
    socialTitle: "Our Menu | Coffee, Food & Drinks · Menu Pika Piko Cafe",
    socialDescription: "Explore our coffee, food, tea & drinks. Lihat menu Pika Piko Cafe di Cileunyi, Bandung.",
    skip: "Langsung ke menu",
    home: "Pika Piko Cafe — beranda",
    homeLink: "Kembali ke beranda",
    language: "Pilih bahasa",
    languageId: "Bahasa Indonesia",
    languageEn: "English",
    languageIdShort: "ID",
    languageEnShort: "EN",
    eyebrow: "PIKA PIKO CAFE · MENU",
    subtitle: "Coffee, comfort food, dan minuman favorit buat nemenin jeda.",
    viewMenu: "Explore full menu",
    posterLink: "Download QR poster · A4",
    posterHint: "Siap cetak · QR menuju menu digital",
    categoryPhotos: "Foto pilihan dari menu {category}",
    productPhotoAlt: "Foto menu {product}",
    searchLabel: "Find your favorite",
    searchPlaceholder: "Coffee, matcha, nasi...",
    searchResults: "{count} menu ditemukan",
    searchAvailable: "{count} pilihan tersedia",
    searchEmpty: "Belum ketemu? Try kata kunci lain.",
    categoryNavLabel: "Browse kategori menu",
    allCategories: "All Menu",
    backToTop: "Kembali ke atas",
    temperatureLabel: "Serving options",
    cold: "Cold",
    hot: "Hot",
    visitEyebrow: "FIND US",
    visitTitle: "Kunjungi Pika Piko Cafe.",
    addressLabel: "Alamat",
    directions: "Get directions on Google Maps",
    whatsapp: "Chat via WhatsApp",
    footerHome: "Pika Piko Cafe",
    footerNote: "Menu dan harga dapat berubah."
  },
  en: {
    title: "Our Menu",
    description: "Explore coffee, food, mocktails, tea, and herbal drinks at Pika Piko Cafe in Cileunyi, Bandung.",
    socialTitle: "Our Menu | Coffee, Food & Drinks · Menu Pika Piko Cafe",
    socialDescription: "Explore our coffee, food, tea & drinks. Lihat menu Pika Piko Cafe di Cileunyi, Bandung.",
    skip: "Skip to menu",
    home: "Pika Piko Cafe — home",
    homeLink: "Back to home",
    language: "Choose language",
    languageId: "Bahasa Indonesia",
    languageEn: "English",
    languageIdShort: "ID",
    languageEnShort: "EN",
    eyebrow: "PIKA PIKO CAFE · MENU",
    subtitle: "Coffee, comforting food, and drinks to enjoy while you unwind.",
    viewMenu: "View the full menu",
    posterLink: "Download QR poster · A4",
    posterHint: "For printing · QR links to the digital menu",
    categoryPhotos: "Selected photos from the {category} menu",
    productPhotoAlt: "Menu photo: {product}",
    searchLabel: "Search the menu",
    searchPlaceholder: "Search coffee, matcha, nasi...",
    searchResults: "{count} menu items found",
    searchAvailable: "{count} items available",
    searchEmpty: "No matches yet. Try another search.",
    categoryNavLabel: "Browse menu categories",
    allCategories: "All Menu",
    backToTop: "Back to top",
    temperatureLabel: "Serving options",
    cold: "Cold",
    hot: "Hot",
    visitEyebrow: "FIND US IN CILEUNYI",
    visitTitle: "Come see us at Pika Piko.",
    addressLabel: "ADDRESS",
    directions: "Open location in Google Maps",
    whatsapp: "Chat on WhatsApp",
    footerHome: "Pika Piko Cafe",
    footerNote: "Menu and prices may change."
  }
} satisfies Record<Language, Record<string, string>>;

const priceFormatter = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export default function MenuPage() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [language, setLanguage] = useState<Language>(readLanguagePreference);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const text = copy[language];
  const selectLanguage = (nextLanguage: Language) => {
    setLanguage(nextLanguage);
    saveLanguagePreference(nextLanguage);
  };
  const normalizedSearch = search.trim().toLocaleLowerCase();
  const searchedCategories = categories
    .map((category) => {
      if (!normalizedSearch) return category;
      const matchesCategory = `${category.title.en} ${category.title.id} ${category.description.en} ${category.description.id}`
        .toLocaleLowerCase()
        .includes(normalizedSearch);
      const matchingItems = category.items.filter((item) =>
        `${item.name} ${item.note?.id ?? ""} ${item.note?.en ?? ""}`.toLocaleLowerCase().includes(normalizedSearch)
      );
      return { ...category, items: matchesCategory ? category.items : matchingItems };
    })
    .filter((category) => category.items.length > 0);
  const visibleCategories = selectedCategory === "all"
    ? searchedCategories
    : searchedCategories.filter((category) => category.id === selectedCategory);
  const visibleItemCount = visibleCategories.reduce((total, category) => total + category.items.length, 0);
  const totalItemCount = categories.reduce((total, category) => total + category.items.length, 0);
  const renderCategory = (category: MenuCategory) => (
    <section className="digital-menu-category" id={`menu-${category.id}`} key={category.id}>
      <div className="digital-menu-category-heading">
        <span className="digital-menu-category-number">{String(posterCategoryNumbers[category.id] ?? 0).padStart(2, "0")}</span>
        <h2 className="digital-menu-category-title">{category.title[language]}</h2>
        <p className="digital-menu-category-description">{category.description[language]}</p>
      </div>
      {category.images && category.images.length > 0 && (
        <div className="digital-menu-category-gallery" role="group" aria-label={text.categoryPhotos.replace("{category}", category.title[language])}>
          {category.images.map((image) => <img src={image} alt="" loading="lazy" decoding="async" key={image} />)}
        </div>
      )}
      <ul className="digital-menu-item-list">
        {category.items.map((item) => (
          <li className={`digital-menu-item${item.image ? " has-image" : ""}`} key={item.name}>
            {item.image && <img className="digital-menu-item-image" src={item.image} alt={text.productPhotoAlt.replace("{product}", item.name)} loading="lazy" decoding="async" />}
            <div className="digital-menu-item-details">
              <h3 className="digital-menu-item-name">{item.name}</h3>
              {item.note && <p className="digital-menu-item-note">{item.note[language]}</p>}
              {item.temperatures && item.temperatures.length > 0 && (
                <p className="digital-menu-item-options" aria-label={text.temperatureLabel}>
                  {item.temperatures.map((temperature) => text[temperature]).join(" Â· ")}
                </p>
              )}
            </div>
            <strong className="digital-menu-item-price">{priceFormatter.format(item.price)}</strong>
          </li>
        ))}
      </ul>
      {category.notes && category.notes.length > 0 && (
        <div className="digital-menu-category-notes">
          {category.notes.map((note) => <p className="digital-menu-note" key={note.id}>{note[language]}</p>)}
        </div>
      )}
    </section>
  );

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = text.title;
    const metaValues: Record<string, string> = {
      'meta[name="description"]': text.description,
      'meta[property="og:url"]': `${window.location.origin}/menu.html`,
      'meta[property="og:title"]': text.socialTitle,
      'meta[property="og:description"]': text.socialDescription,
      'meta[name="twitter:title"]': text.socialTitle,
      'meta[name="twitter:description"]': text.socialDescription
    };
    Object.entries(metaValues).forEach(([selector, value]) => {
      const meta = document.querySelector<HTMLMetaElement>(selector);
      if (meta) meta.content = value;
    });
    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (canonical) canonical.href = `${window.location.origin}/menu.html`;
  }, [language, text.description, text.title]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const targetId = window.location.hash.slice(1);
      if (!targetId) return;
      document.getElementById(targetId)?.scrollIntoView({ behavior: "instant", block: "start" });
    }, 150);
    const handleHashChange = () => {
      const targetId = window.location.hash.slice(1);
      if (targetId) document.getElementById(targetId)?.scrollIntoView({ behavior: "instant", block: "start" });
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  useEffect(() => {
    const updateBackToTop = () => setShowBackToTop(window.scrollY > 520);
    updateBackToTop();
    window.addEventListener("scroll", updateBackToTop, { passive: true });
    return () => window.removeEventListener("scroll", updateBackToTop);
  }, []);

  return (
    <div className="menu-page-body min-h-screen">
      <a className="menu-skip-link" href="#menu-content">{text.skip}</a>
      <header className="digital-menu-header">
        <a className="digital-menu-brand" href="/" aria-label={text.home}>
          <img className="digital-menu-mark" src={pikaPikoLogo} alt="" />
          <span className="digital-menu-wordmark"><strong>pika piko</strong><small>CAFE</small></span>
        </a>
        <div className="digital-menu-controls">
          <div className="language-switch" role="group" aria-label={text.language}>
            <button type="button" className={language === "id" ? "active" : ""} aria-label={text.languageId} aria-pressed={language === "id"} onClick={() => selectLanguage("id")}>{text.languageIdShort}</button>
            <button type="button" className={language === "en" ? "active" : ""} aria-label={text.languageEn} aria-pressed={language === "en"} onClick={() => selectLanguage("en")}>{text.languageEnShort}</button>
          </div>
          <a className="back-home-link" href="/">{text.homeLink}</a>
        </div>
      </header>
      <main className="digital-menu-main" id="menu-content">
        <div className="digital-menu-shell">
          <section className="digital-menu-intro" aria-labelledby="menu-page-title">
            <figure className="digital-menu-intro-image" aria-hidden="true">
              <img src={cafeEspressoBar} alt="" fetchPriority="high" />
            </figure>
            <p className="digital-menu-eyebrow">{text.eyebrow}</p>
            <h1 id="menu-page-title">{text.title}</h1>
            <p className="digital-menu-description">{text.subtitle}</p>
            <div className="digital-menu-actions">
              <a className="menu-view-full" href="#menu-category-results">
                <span>{text.viewMenu}</span><span aria-hidden="true">↓</span>
              </a>
              <a className="poster-download-link" href="/menu-poster.svg" download="menu-pika-piko-a4.svg">
                <span>{text.posterLink}</span><span aria-hidden="true">↓</span>
              </a>
              <span className="poster-format">{text.posterHint}</span>
            </div>
          </section>
          <div className="digital-menu-search">
            <label htmlFor="menu-search">{text.searchLabel}</label>
            <input
              id="menu-search"
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={text.searchPlaceholder}
              aria-controls="menu-category-results"
            />
            <p className="digital-menu-search-results" role="status" aria-live="polite">
              {normalizedSearch
                ? (visibleItemCount > 0 ? text.searchResults : text.searchEmpty).replace("{count}", String(visibleItemCount))
                : text.searchAvailable.replace("{count}", String(selectedCategory === "all" ? totalItemCount : visibleItemCount))}
            </p>
          </div>
          {categories.length > 0 && (
            <nav className="menu-category-nav" aria-label={text.categoryNavLabel}>
              <button
                type="button"
                className={selectedCategory === "all" ? "active" : ""}
                aria-pressed={selectedCategory === "all"}
                aria-controls="menu-category-results"
                onClick={() => setSelectedCategory("all")}
              >
                {text.allCategories}
              </button>
              {categories.map((category) => (
                <button
                  type="button"
                  className={selectedCategory === category.id ? "active" : ""}
                  aria-pressed={selectedCategory === category.id}
                  aria-controls="menu-category-results"
                  onClick={() => setSelectedCategory(category.id)}
                  key={category.id}
                >
                  {category.title[language]}
                </button>
              ))}
            </nav>
          )}
          <div className="digital-menu-paper" id="menu-category-results">
            <div className={`digital-menu-categories${selectedCategory !== "all" ? " is-filtered" : ""}`}>
              {selectedCategory === "all" ? (
                paperColumns.map((column, columnIndex) => (
                  <div className="digital-menu-category-column" key={`paper-column-${columnIndex}`}>
                    {column.map((categoryId) => {
                      const category = visibleCategories.find((entry) => entry.id === categoryId);
                      return category ? renderCategory(category) : null;
                    })}
                  </div>
                ))
              ) : visibleCategories.map(renderCategory)}
            </div>
          </div>
          <section className="digital-menu-visit">
            <div className="digital-menu-visit-copy">
              <p className="digital-menu-eyebrow">{text.visitEyebrow}</p>
              <h2>{text.visitTitle}</h2>
              <p className="digital-menu-visit-address-label">{text.addressLabel}</p>
              <address className="digital-menu-visit-address">{cafeInfo.address.join(", ")}</address>
            </div>
            <div className="digital-menu-visit-actions">
              <a href={cafeInfo.mapsUrl} target="_blank" rel="noopener noreferrer">
                <span>{text.directions}</span><span aria-hidden="true">↗</span>
              </a>
              <a href={cafeInfo.whatsappUrl} target="_blank" rel="noopener noreferrer">
                <span>{text.whatsapp}</span><span aria-hidden="true">↗</span>
              </a>
            </div>
          </section>
        </div>
      </main>
      <footer className="digital-menu-footer"><a href="/">{text.footerHome}</a><span>{text.footerNote}</span></footer>
      <button
        className={`menu-back-to-top${showBackToTop ? " is-visible" : ""}`}
        type="button"
        aria-label={text.backToTop}
        title={text.backToTop}
        tabIndex={showBackToTop ? 0 : -1}
        onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" })}
      >
        <span aria-hidden="true">↑</span>
      </button>
    </div>
  );
}
