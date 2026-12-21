// read-barcodes.swift <image.png> [...]: prints one JSON line per image with the barcodes that the macOS Vision
// framework finds: [{"symbology": "...", "payload": "..."}]. macOS only; the grader skips barcode checks without it.
import Foundation
import Vision
import AppKit

for path in CommandLine.arguments.dropFirst() {
    var found: [[String: String]] = []
    if let image = NSImage(contentsOfFile: path),
       let cg = image.cgImage(forProposedRect: nil, context: nil, hints: nil) {
        let request = VNDetectBarcodesRequest()
        try? VNImageRequestHandler(cgImage: cg, options: [:]).perform([request])
        for obs in request.results ?? [] {
            found.append(["symbology": obs.symbology.rawValue, "payload": obs.payloadStringValue ?? ""])
        }
    }
    let data = try! JSONSerialization.data(withJSONObject: ["image": path, "barcodes": found])
    print(String(data: data, encoding: .utf8)!)
}
