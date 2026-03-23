import { runWeather } from './tools/weatherTool';
async function test() {
    try {
        console.log("Fetching weather...");
        const res = await runWeather({ city: "Delhi" });
        console.log(res);
    } catch (e) {
        console.error(e);
    }
}
test();
