// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "forge-std/Script.sol";
import {TheClawsino} from "../src/DarksolHouseBankroll.sol";

contract DeployClawsino is Script {
    function run() external returns (TheClawsino deployed) {
        uint256 privateKey = vm.envUint("PRIVATE_KEY");
        vm.startBroadcast(privateKey);
        deployed = new TheClawsino();
        vm.stopBroadcast();
    }
}
