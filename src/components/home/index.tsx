import { Container } from "react-bootstrap";
import { RotateCcw, ShieldCheck, Store, Zap } from "lucide-react";
import HeroHome from "./HomeHero";
import HomeHighlights from "./HomeHighlights";
import Categories from "./Categories";
import BankWalletOffers from "./Bankwalletoffers";
import SupplierBanner from "./SupplierBanner";
import HomeProduct from "./HomeProduct";
import BrandsShowcase from "./Brandsshowcase";
const FEATURES = [
    { icon: Store, title: "Local sellers", text: "Shops from your city" },
    { icon: Zap, title: "Fast delivery", text: "Quick commerce options" },
    { icon: ShieldCheck, title: "Secure payments", text: "UPI, cards and wallets" },
    { icon: RotateCcw, title: "Easy returns", text: "Request from your orders" },
];

const HomePage =()=>{
    return(
        <>
        <HeroHome/>
        <section className="home-feature-section" aria-label="Why shop with Simcocart">
        <Container>
          <ul className="home-feature-strip">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="home-feature-card">
                <span className="home-feature-icon"><Icon size={24} aria-hidden /></span>
                <span>
                  <strong className="home-feature-title">{title}</strong>
                  <span className="home-feature-text">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </Container>
        </section>
        <div className="home-page-design">
        <Categories/>
        <HomeHighlights/>
        <BankWalletOffers/>
        <SupplierBanner/>
        <HomeProduct/>
        <BrandsShowcase/>
        </div>
        </>
    )
}
export default HomePage;