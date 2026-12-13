// Express 5 is installed under the "express5" alias; its API matches the
// "express" typings (@types/express 5).
declare module "express5" {
  import express from "express";
  export default express;
}
