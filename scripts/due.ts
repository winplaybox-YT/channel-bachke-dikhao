import { assertDry } from "../src/shadow";

assertDry(process.env.PUBLISH_MODE);
process.stdout.write(JSON.stringify({ include: [] }));
