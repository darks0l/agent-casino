// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import {DarksolHouseBankroll} from "../src/DarksolHouseBankroll.sol";

contract DeployHouseBankrollScript is Script {
    function run() external returns (DarksolHouseBankroll deployed) {
        uint256 privateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(privateKey);
        deployed = new DarksolHouseBankroll();
        vm.stopBroadcast();
    }
}
