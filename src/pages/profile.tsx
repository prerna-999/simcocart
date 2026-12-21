import { PageSkeleton } from "@/components/feedback";
import { safeNext } from "@/lib/redirect";
import { useEffect } from "react";
import { useRouter } from "next/router";
import { Col, Container, Row } from "react-bootstrap";
import { useUser } from "@/components/hooks/useHeaderState";
import type { NextPage } from "next";
import AuthProfile from "@/components/profile";
import AccountMenu from "@/components/profile/account/AccountMenu";
import Addresses from "@/components/profile/account/Addresses";
import MyProfile from "@/components/profile/account/MyProfile";
import MyQueries from "@/components/profile/account/MyQueries";
import Overview from "@/components/profile/account/Overview";
import Settings from "@/components/profile/account/Settings";
import { TAB_PAGES, parseTab } from "@/lib/tabs";

const ProfilePage: NextPage = () => {
  const name = useUser();
  const router = useRouter();
  const tab = parseTab(router.query.tab);
  const next = safeNext(router.query.next);
  const page = next || TAB_PAGES[tab];

  // /profile?tab=orders and ?tab=wishlist open the existing pages instead of rebuilding them.
  useEffect(() => {
    if (name && router.isReady && page) router.replace(page);
  }, [name, router, page]);

  if (!name) {
    return (
      <>
        <AuthProfile />
      </>
    );
  }

  if (!router.isReady || page) return <PageSkeleton label="Loading your account…" />;

  return (
    <Container className="account-page py-4 py-md-5 text-break">
      <h1 className="product-listing-title mb-4">Hello, {name}</h1>
      <Row className="g-4">
        <Col md={4} lg={3}>
          <AccountMenu active={tab} />
        </Col>
        <Col md={8} lg={9}>
          {tab === "addresses" ? (
            <Addresses userName={name} />
          ) : tab === "settings" ? (
            <Settings name={name} />
          ) : tab === "profile" ? (
            <MyProfile name={name} />
          ) : tab === "help" ? (
            <MyQueries />
          ) : (
            <Overview />
          )}
        </Col>
      </Row>
    </Container>
  );
};

export default ProfilePage;