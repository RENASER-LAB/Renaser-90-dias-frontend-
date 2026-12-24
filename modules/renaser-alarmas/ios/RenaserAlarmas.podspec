require 'json'

package = JSON.parse(File.read(File.join(__dir__, '..', 'package.json')))

Pod::Spec.new do |s|
  s.name           = 'RenaserAlarmas'
  s.version        = package['version']
  s.summary        = package['description']
  s.license        = 'UNLICENSED'
  s.author         = 'Renaser'
  s.homepage       = 'https://github.com/RENASER-LAB'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: 'https://github.com/RENASER-LAB' }
  s.static_framework = true

  s.dependency 'ExpoModulesCore'
  # AlarmKit solo existe desde iOS 26: enlazado débil para que la app abra en iPhones anteriores.
  s.weak_frameworks = 'AlarmKit'

  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = '**/*.{h,m,swift}'
end
