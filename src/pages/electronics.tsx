import type { GetServerSideProps } from 'next';

export const getServerSideProps: GetServerSideProps = async () => ({
  redirect: { destination: '/category/electronics', permanent: false },
});

export default function Redirect() {
  return null;
}
