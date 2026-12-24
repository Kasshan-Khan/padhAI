import Navbar from './navbar';
import { Hills, HillsSmall } from './Art';

const AuthLayout = ({ title, intro, children }) => (
  <div className="min-h-screen flex flex-col">
    <Navbar />
    <main className="page w-full flex-1 pb-10 grid lg:grid-cols-2 gap-x-14 gap-y-6 items-center content-start lg:content-stretch">
      <div className="scene lg:h-full lg:max-h-[44rem] lg:min-h-[34rem]">
        <div className="[&>svg]:!hidden lg:[&>svg]:!block"><Hills rise /></div>
        <div className="relative px-6 pt-6 lg:px-11 lg:pt-11">
          <h1 className="text-3xl lg:text-5xl font-bold">{title}</h1>
          {intro && <p className="mt-2 text-lg max-w-sm">{intro}</p>}
        </div>
        <div className="lg:hidden [&>svg]:!block [&>svg]:!h-36 [&>svg]:mt-0"><HillsSmall rise /></div>
      </div>
      <div className="w-full max-w-md mx-auto">{children}</div>
    </main>
  </div>
);

export default AuthLayout;
