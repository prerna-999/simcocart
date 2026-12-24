import SellSimcoCartBanner from "./SellSimcoCartBanner";
import WhySell from "./WhySell";
import HowItWorks from "./HowItWorks";
import Categories from "./Categories";
import Plans from "./Plans";
import SellTestimonials from "./SellTestimonials";
import SellFaq from "./SellFaq";
import SellContact from "./SellContact";
import SellerRegisterModal from "./SellerRegisterModal";
import { useState } from "react";
const SellSimcoCartPage =() =>{
    const [plan, setPlan] = useState<string | null>(null);
    const register = (name = "Starter") => setPlan(name);
    return(
        <>
        <SellSimcoCartBanner onRegister={register}/>
        <WhySell/>
        <HowItWorks/>
        <Categories/>
        <Plans onRegister={register}/>
        <SellTestimonials/>
        <SellFaq/>
        <SellContact onRegister={register}/>
        {plan && <SellerRegisterModal plan={plan} onClose={() => setPlan(null)}/>}
        </>
    )
}
export default SellSimcoCartPage;