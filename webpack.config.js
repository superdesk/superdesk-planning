var path = require('path');
var webpack = require('webpack');
var coreDir = path.dirname(require.resolve('superdesk-core/package.json'));
var commonDir = path.dirname(require.resolve('@sourcefabric/common/package.json', {paths: [coreDir]}));
var dateFnsDir = path.dirname(require.resolve('date-fns', {paths: [commonDir]}));
var dateFnsTzDir = path.dirname(require.resolve('@sourcefabric/date-fns-tz/package.json', {paths: [coreDir]}));

module.exports = {
    entry: [path.join(__dirname, 'index')],
    devtool: 'inline-source-map', //just do inline source maps instead of the default
    output: {
        path: path.join(process.cwd(), 'dist'),
        filename: 'app.bundle.js',
    },
    resolve: {
        modules: [
            __dirname,
            path.join(__dirname, 'client'),
            path.join(__dirname, 'node_modules/superdesk-core'),
            path.join(__dirname, 'node_modules/superdesk-core/scripts'),
            path.join(__dirname, 'node_modules/superdesk-core/styles/sass'),
            'node_modules'
        ],
        extensions: ['.js', '.jsx', '.json', '.ts', '.tsx'],
        alias: {
            images: path.resolve(__dirname, 'node_modules/superdesk-core/images'),
            'draft-js': '@sourcefabric/draft-js',
        }
    },
    module: {
        rules: [
            {
                test: /\.(ts|tsx|js|jsx)?$/,
                include: [
                    path.join(__dirname, 'client'),
                    path.join(__dirname, 'index.ts'),
                    path.join(__dirname, 'node_modules/superdesk-core'),
                    path.join(__dirname, 'node_modules/superdesk-ui-framework/node_modules/date-fns'),
                    dateFnsDir,
                    dateFnsTzDir,
                ],
                loader: 'ts-loader',
                options: {
                    transpileOnly: true
                }
            },
            {
                test: /\.html$/,
                loader: 'html-loader'
            },
            {
                test: /\.css$/,
                use: [
                    'style-loader',
                    'css-loader'
                ]
            },
            {
                test: /\.scss$/,
                use: [
                    'style-loader',
                    'css-loader',
                    'sass-loader'
                ]
            },
            {
                test: /\.(png|gif|jpeg|jpg|woff|woff2|eot|ttf|svg)(\?.*$|$)/,
                loader: 'file-loader'
            }
        ],
    },
    externals: {
        cheerio: 'window',
        'react/addons': true,
        'react/lib/ExecutionEnvironment': true,
        'react/lib/ReactContext': true
    },

    // Define mock gettext ('required when running unit_tests for planning)
    plugins: [
        new webpack.DefinePlugin({
            gettext: 'function gettext(msg) { return msg; }',
            __SUPERDESK_CONFIG__: JSON.stringify({view: {}}),
        }),
    ],
};
