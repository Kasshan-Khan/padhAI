import { Link } from 'react-router-dom';
import { Hills, HillsSmall } from './components/Art';
import Navbar from './components/navbar';

const NotFound = () => (
  <div className="min-h-screen">
    <Navbar />
    <main className="page pb-10">
      <div className="scene md:min-h-[26rem]">
        <Hills progress={0.2} />
        <div className="relative px-6 pt-7 md:pl-12 md:pt-14 md:pb-28 md:max-w-md">
          <h1 className="text-4xl md:text-5xl font-bold">This page does not exist</h1>
          <p className="mt-2 text-lg">The address may be old or mistyped.</p>
          <Link to="/dashboard" className="btn btn-primary btn-lg mt-6">Go to Today</Link>
        </div>
        <HillsSmall progress={0.2} />
      </div>
    </main>
  </div>
);

export default NotFound;
