import RoundedDashedBox from "./components/RoundedDashedBox";

const ApplicationRouter = () => {
  return (
    <div className="w-full h-screen grid place-content-center">
      <RoundedDashedBox radius={0}>
        <span className="text-yellow-400 text-2xl font-semibold tracking-wide">
          TRACKADEMIC
        </span>
      </RoundedDashedBox>
    </div>
  );
};

export default ApplicationRouter;
