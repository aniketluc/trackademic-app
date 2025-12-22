const ErrorComponent = ({ error }: { error: Error }) => {
  return <div>{error.message}</div>;
};

export default ErrorComponent;
