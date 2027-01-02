import fhevmPlugin from '@fhevm/hardhat-plugin-v3';
import hardhatToolboxViemPlugin from '@nomicfoundation/hardhat-toolbox-viem';
import { defineConfig } from 'hardhat/config';
export default defineConfig({
  plugins: [hardhatToolboxViemPlugin, fhevmPlugin],
  solidity: { profiles: { default: { version: '0.8.27', settings: { evmVersion: 'cancun' } } } },
  networks: { hardhatMainnet: { type: 'edr-simulated', chainType: 'l1' } }
});
