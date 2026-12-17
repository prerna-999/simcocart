import { Container } from "react-bootstrap";
import { useUser } from "@/components/hooks/useHeaderState";
import { setUserName } from "@/lib/Header";
import type { NextPage } from "next";
import AuthProfile from "@/components/profile";

const ProfilePage: NextPage = () => {
  const name = useUser();
  if (name) {
    return (
      <Container className="py-5 text-break">
        <h1 className="product-listing-title mb-3">Hello, {name}</h1>
        <button className="pincode-apply" onClick={() => setUserName(null)}>Log out</button>
      </Container>
    );
  }

  return <AuthProfile />;
};

export default ProfilePage;