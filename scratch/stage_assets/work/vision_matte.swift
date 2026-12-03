import Foundation
import Vision
import CoreImage
import AppKit

guard CommandLine.arguments.count == 3 else {
    fputs("Usage: vision_matte <input_image> <output_alpha_png>\n", stderr)
    exit(1)
}

let inURL = URL(fileURLWithPath: CommandLine.arguments[1])
let outURL = URL(fileURLWithPath: CommandLine.arguments[2])

guard let ciImage = CIImage(contentsOf: inURL) else {
    fputs("Failed to load image: \(inURL.path)\n", stderr)
    exit(1)
}

let request = VNGenerateForegroundInstanceMaskRequest()
let handler = VNImageRequestHandler(ciImage: ciImage, options: [:])

do {
    try handler.perform([request])
    guard let result = request.results?.first else {
        fputs("No foreground mask returned for \(inURL.path)\n", stderr)
        exit(2)
    }
    let maskPixelBuffer = try result.generateScaledMaskForImage(forInstances: result.allInstances, from: handler)
    let maskCI = CIImage(cvPixelBuffer: maskPixelBuffer)
    let ctx = CIContext(options: [.workingColorSpace: NSNull()])
    guard let cgMask = ctx.createCGImage(maskCI, from: maskCI.extent) else {
        fputs("Failed to create CGImage from mask\n", stderr)
        exit(3)
    }
    let rep = NSBitmapImageRep(cgImage: cgMask)
    guard let pngData = rep.representation(using: .png, properties: [:]) else {
        fputs("Failed to encode PNG\n", stderr)
        exit(4)
    }
    try pngData.write(to: outURL)
    print("OK \(outURL.path) (\(cgMask.width)x\(cgMask.height))")
} catch {
    fputs("Vision error: \(error)\n", stderr)
    exit(5)
}
