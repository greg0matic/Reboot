import functions from "@google-cloud/functions-framework";
import {expressApp} from "./app";

const app = expressApp();

// Register an HTTP function with the Functions Framework that will be executed
// when you make an HTTP request to the deployed function's endpoint.
functions.http('helloGET', app);
