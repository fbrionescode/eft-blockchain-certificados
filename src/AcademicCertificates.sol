// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title Registro Inmutable de Certificados Académicos
 * @dev Contrato inteligente para emisión, verificación y revocación lógica de títulos
 *      académicos asociados a la wallet pública del egresado (modelo no transferible).
 */
contract AcademicCertificates is Ownable, ReentrancyGuard {

    struct Certificado {
        uint256 idCertificado;
        string nombreGraduado;
        bytes32 hashContenido;
        bool activo;
    }

    mapping(address => Certificado) public certificados;

    event CertificadoEmitido(address indexed studentWallet, uint256 idCertificado, bytes32 hashContenido);
    event CertificadoInvalidado(address indexed studentWallet, uint256 idCertificado);

    constructor() Ownable(msg.sender) {}

    function emitirCertificado(
        address studentWallet,
        uint256 idCertificado,
        string memory nombreGraduado,
        bytes32 hashContenido
    ) external onlyOwner nonReentrant {
        // TODO 1 [IE5]: Evitar emisión a la dirección nula
        require(studentWallet != address(0), "La wallet del estudiante no puede ser la direccion cero");

        // Validación defensiva adicional: el folio debe ser mayor a 0 para que el control de duplicados sea consistente
        require(idCertificado > 0, "El ID del certificado debe ser mayor a cero");

        // TODO 2 [IE4]: Evitar duplicidad de certificados por wallet
        require(certificados[studentWallet].idCertificado == 0, "Esta wallet ya posee un certificado registrado");

        // TODO 3 [IE2]: Evitar hashes criptográficos vacíos
        require(hashContenido != bytes32(0), "El hash del contenido no puede estar vacio");

        certificados[studentWallet] = Certificado({
            idCertificado: idCertificado,
            nombreGraduado: nombreGraduado,
            hashContenido: hashContenido,
            activo: true
        });

        emit CertificadoEmitido(studentWallet, idCertificado, hashContenido);
    }

    function invalidarCertificado(address studentWallet) external onlyOwner nonReentrant {
        // TODO 4 [IE4]: Verificar que el certificado exista y esté activo antes de revocarlo
        require(certificados[studentWallet].activo == true, "El certificado no existe o ya esta inactivo");

        certificados[studentWallet].activo = false;

        emit CertificadoInvalidado(studentWallet, certificados[studentWallet].idCertificado);
    }

    function verificarCertificado(address studentWallet)
        external
        view
        returns (
            uint256 idCertificado,
            string memory nombreGraduado,
            bytes32 hashContenido,
            bool activo
        )
    {
        // TODO 5 [IE5]: Validar que exista un certificado vigente para la wallet consultada
        require(certificados[studentWallet].activo == true, "No existe un certificado activo para esta wallet");

        Certificado memory cert = certificados[studentWallet];
        return (cert.idCertificado, cert.nombreGraduado, cert.hashContenido, cert.activo);
    }
}
