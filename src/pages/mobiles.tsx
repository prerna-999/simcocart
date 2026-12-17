import type { GetServerSideProps } from 'next';

// Old page now opens the common category design.
export const getServerSideProps: GetServerSideProps = async () => ({
  redirect: { destination: '/category/electronics/mobiles', permanent: false },
});

export default function Redirect() {
  return null;
}
