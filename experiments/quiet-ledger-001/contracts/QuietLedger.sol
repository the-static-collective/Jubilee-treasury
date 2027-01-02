// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;
import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @notice Nonredeemable test credits, not a token or custody service.
contract QuietLedger is ZamaBscConfig {
    uint64 public constant TEST_SUPPLY = 1000;
    address public immutable steward;
    mapping(address => bool) public enrolled;
    mapping(address => bool) public canSpend;
    mapping(address => euint64) private balances;
    mapping(bytes32 => bool) public witnessed;
    error Forbidden();
    error Invalid();
    event Enrolled(address indexed participant);
    event SpendPermission(address indexed participant, bool permitted);
    event ContributionWitnessed(bytes32 indexed receipt);
    event TransferAttempt(address indexed from, address indexed to);

    constructor() {
        // Only local mock development or BSC testnet. No mainnet deployment.
        if (block.chainid != 97 && block.chainid != 31337) revert Invalid();
        steward = msg.sender;
        enrolled[msg.sender] = true;
        canSpend[msg.sender] = true;
        _store(msg.sender, FHE.asEuint64(TEST_SUPPLY));
    }
    function enroll() external {
        if (enrolled[msg.sender]) revert Invalid();
        enrolled[msg.sender] = true;
        _store(msg.sender, FHE.asEuint64(0));
        emit Enrolled(msg.sender);
    }
    function setSpendPermission(address participant, bool permitted) external {
        if (msg.sender != steward) revert Forbidden();
        if (!enrolled[participant] || participant == steward) revert Invalid();
        canSpend[participant] = permitted;
        emit SpendPermission(participant, permitted);
    }
    // Random opaque receipt identifiers only. No personal data, no low entropy hashes.
    // Witnessing never changes balances or permissions.
    function witness(bytes32 receipt) external {
        if (msg.sender != steward) revert Forbidden();
        if (receipt == bytes32(0) || witnessed[receipt]) revert Invalid();
        witnessed[receipt] = true;
        emit ContributionWitnessed(receipt);
    }
    function balanceHandle(address participant) external view returns (euint64) {
        if (!enrolled[participant]) revert Invalid();
        return balances[participant];
    }
    function transfer(address to, externalEuint64 input, bytes calldata proof) external {
        if (!canSpend[msg.sender]) revert Forbidden();
        if (!enrolled[to] || to == msg.sender) revert Invalid();
        euint64 requested = FHE.fromExternal(input, proof);
        // Insufficient funds produces encrypted zero; no public outcome branch.
        euint64 moved = FHE.select(FHE.le(requested, balances[msg.sender]), requested, FHE.asEuint64(0));
        // Fixed supply invariant bounds both balances and prevents uint64 overflow.
        _store(msg.sender, FHE.sub(balances[msg.sender], moved));
        _store(to, FHE.add(balances[to], moved));
        emit TransferAttempt(msg.sender, to);
    }
    function _store(address participant, euint64 value) private {
        balances[participant] = value;
        FHE.allowThis(value);
        FHE.allow(value, participant);
    }
}
