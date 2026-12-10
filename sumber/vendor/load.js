// Memuat tiga puppet apa adanya (tanpa ubah file asli). Tiap karakter punya Puppet/Poses sendiri.
const U = {}; U.Puppet = require('./utama/puppet.js'); U.Poses = require('./utama/poses.js');
globalThis.Puppet = U.Puppet; globalThis.Poses = U.Poses;
U.Powers = require('./utama/powers.js');
delete globalThis.Puppet; delete globalThis.Poses;
const N = { Puppet: require('./putih/puppet.js'), Poses: require('./putih/poses.js') };
const G = { Puppet: require('./gadis/puppet.js'), Poses: require('./gadis/poses.js') };
module.exports = { U, N, G };
