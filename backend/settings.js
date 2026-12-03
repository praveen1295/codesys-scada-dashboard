module.exports = {
    uiPort: process.env.PORT || 1880,
    httpAdminRoot: "/admin",
    httpNodeRoot: "/",
    userDir: "./",
    flowFile: "flows.json",
    httpNodeCors: {
        origin: "*",
        methods: "GET,PUT,POST,DELETE"
    },
    functionGlobalContext: {}
};