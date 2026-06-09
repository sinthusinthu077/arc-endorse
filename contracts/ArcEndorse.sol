// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// Endorse skills of other addresses (LinkedIn-style). One endorsement per (endorser, target, skill).
contract ArcEndorse {
    struct Endorsement { address endorser; address target; string skill; string note; uint256 at; }
    Endorsement[] public endorsements;
    mapping(address => uint256[]) public received;
    mapping(address => uint256[]) public given;
    mapping(bytes32 => bool) public exists;
    event Endorsed(uint256 indexed id, address endorser, address target, string skill);
    function endorse(address target, string calldata skill, string calldata note) external {
        require(target != msg.sender && target != address(0), "Invalid");
        bytes32 k = keccak256(abi.encodePacked(msg.sender, target, skill));
        require(!exists[k], "Already endorsed");
        exists[k] = true;
        uint256 id = endorsements.length;
        endorsements.push(Endorsement(msg.sender, target, skill, note, block.timestamp));
        received[target].push(id); given[msg.sender].push(id);
        emit Endorsed(id, msg.sender, target, skill);
    }
    function getEndorsement(uint256 id) external view returns (Endorsement memory) { return endorsements[id]; }
    function getReceived(address u) external view returns (uint256[] memory) { return received[u]; }
    function getGiven(address u) external view returns (uint256[] memory) { return given[u]; }
    function endorsementCount(address u) external view returns (uint256) { return received[u].length; }
    function total() external view returns (uint256) { return endorsements.length; }
}