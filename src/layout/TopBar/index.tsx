import TopBar from "./TopBar";
import HeaderMain from "./HeaderMain";
import { useHeaderConfig } from "@/components/hooks/useHeaderState";

const Header = () => {
  const config = useHeaderConfig();
  return (
    <>
      <TopBar config={config} />
      <HeaderMain config={config} />
    </>
  );
};
export default Header;
